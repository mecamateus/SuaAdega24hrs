-- Modelo documental (NoSQL) dentro do PostgreSQL, com JSONB.
--
-- Por quê: o núcleo transacional (estoque, pedido, pagamento, promoção) continua relacional, com consistência
-- forte (ver docs/mercado/adr/0001). Mas duas partes do domínio têm forma de DOCUMENTO, não de tabela:
--
--   1) A ficha do produto: cada categoria tem atributos diferentes (cerveja tem estilo e amargor; vinho tem
--      uvas, país e doçura; gelo tem peso; snack tem sabor). Em tabela, isso viraria dezenas de colunas quase
--      sempre vazias ou um EAV difícil de consultar. Como documento, cada produto guarda só o que faz sentido
--      para ele, e uma categoria nova não exige migração.
--   2) O histórico de eventos dos pedidos: cada evento carrega um "retrato" do pedido naquele momento
--      (status, itens, total, canal). É escrito uma vez, lido em lote e nunca atualizado — padrão típico
--      de banco de documentos/event log.
--
-- JSONB guarda o documento em formato binário, indexável com GIN e consultável com os operadores
-- de documento (@> contém, ? tem chave, ->> campo, jsonb_path_query). Mesmo modelo de dados do MongoDB/
-- Firestore, sem um segundo banco para operar e sem perder a transação com o restante do pedido.

-- ---------------------------------------------------------------------
-- 1) Ficha do produto (documento flexível por categoria)
-- ---------------------------------------------------------------------
alter table produtos add column if not exists ficha jsonb not null default '{}'::jsonb;
alter table produtos drop constraint if exists produtos_ficha_objeto;
alter table produtos add constraint produtos_ficha_objeto check (jsonb_typeof(ficha) = 'object');

-- "Esquema na leitura": a categoria descreve quais campos a ficha costuma ter e como exibi-los.
-- Não é obrigatório (documentos podem ter campos extras); serve para a tela e para as facetas.
alter table categorias add column if not exists esquema_ficha jsonb not null default '[]'::jsonb;
alter table categorias drop constraint if exists categorias_esquema_lista;
alter table categorias add constraint categorias_esquema_lista check (jsonb_typeof(esquema_ficha) = 'array');

-- Índice invertido GIN: acelera "documentos que contêm {...}" (operador @>), como um índice multikey do Mongo.
create index if not exists produtos_ficha_gin on produtos using gin (ficha jsonb_path_ops);

-- Busca por conteúdo do documento. Ex.: {"tipo":"tinto","pais":"Chile"}, {"uvas":["Malbec"]}, {"sem_acucar":true}
create or replace function produtos_por_ficha(p_tenant text, p_filtro jsonb, p_categoria text default null)
returns setof produtos
language sql stable
set search_path = public
as $$
  select p.*
    from produtos p
    join tenants t on t.id = p.tenant_id and t.slug = p_tenant
    left join categorias c on c.id = p.categoria_id
   where p.ativo
     and p.ficha @> coalesce(p_filtro, '{}'::jsonb)
     and (p_categoria is null or c.slug = p_categoria)
   order by p.nome;
$$;

-- Facetas: agrega os valores de cada campo da ficha numa categoria (como um $unwind + $group do Mongo).
-- Listas (uvas, harmoniza...) são "desenroladas" e cada item conta separado. A coluna `filtro` já traz o
-- documento pronto para passar em produtos_por_ficha (ex.: {"uvas":["Malbec"]} ou {"sem_acucar":true}).
drop function if exists facetas_ficha(text, text);
create or replace function facetas_ficha(p_tenant text, p_categoria text)
returns table (chave text, valor text, total bigint, filtro jsonb)
language sql stable
set search_path = public
as $$
  with docs as (
    select p.ficha
      from produtos p
      join tenants t on t.id = p.tenant_id and t.slug = p_tenant
      join categorias c on c.id = p.categoria_id and c.slug = p_categoria
     where p.ativo
  ), campos as (
    select e.key as chave, e.value as v, jsonb_typeof(e.value) = 'array' as lista
      from docs, jsonb_each(docs.ficha) e
  ), valores as (
    select chave, lista, case when lista then x.value else v end as v
      from campos
      left join lateral jsonb_array_elements(case when lista then v else '[]'::jsonb end) x on true
     where not lista or x.value is not null
  )
  select chave,
         v #>> '{}' as valor,
         count(*) as total,
         case when lista then jsonb_build_object(chave, jsonb_build_array(v)) else jsonb_build_object(chave, v) end as filtro
    from valores
   group by chave, v, lista
   order by chave, count(*) desc, v #>> '{}';
$$;

-- Leitura pública (vitrine): só respeitam o RLS de produtos (ativo ou membro do tenant).
grant execute on function produtos_por_ficha(text, jsonb, text) to anon, authenticated;
grant execute on function facetas_ficha(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2) Log de eventos dos pedidos (coleção de documentos, só inserção)
-- ---------------------------------------------------------------------
create table if not exists eventos (
  id         bigint generated always as identity primary key,
  tenant_id  uuid not null references tenants(id) on delete cascade,
  loja_id    uuid references lojas(id) on delete set null,
  tipo       text not null,                     -- pedido.criado, pedido.status
  documento  jsonb not null check (jsonb_typeof(documento) = 'object'),
  criado_em  timestamptz not null default now()
);
create index if not exists eventos_loja_data on eventos (loja_id, criado_em desc);
create index if not exists eventos_documento_gin on eventos using gin (documento jsonb_path_ops);

alter table eventos enable row level security;
drop policy if exists eventos_equipe on eventos;
create policy eventos_equipe on eventos for select using (pode_na_loja(loja_id));
-- ninguém escreve pela API: só o gatilho abaixo (security definer)
revoke insert, update, delete on eventos from anon, authenticated;

create or replace function registrar_evento_pedido()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  atual pedidos%rowtype;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;
  -- o gatilho roda no fim da transação: lê o pedido já com total e itens finais
  select * into atual from pedidos where id = new.id;
  if not found then
    return new;
  end if;
  insert into eventos (tenant_id, loja_id, tipo, documento)
  values (
    new.tenant_id, new.loja_id,
    case tg_op when 'INSERT' then 'pedido.criado' else 'pedido.status' end,
    jsonb_strip_nulls(jsonb_build_object(
      'pedido', new.id,
      'numero', new.numero,
      'canal', new.canal,
      'status', new.status,
      'status_anterior', case when tg_op = 'UPDATE' then old.status end,
      'forma_pagamento', atual.forma_pagamento,
      'tipo_entrega', atual.tipo_entrega,
      'subtotal', atual.subtotal,
      'desconto', atual.desconto,
      'total', atual.total,
      'itens', (select coalesce(jsonb_agg(jsonb_build_object(
                  'produto', i.produto_id, 'nome', i.nome, 'quantidade', i.quantidade, 'preco', i.preco_unitario,
                  'gelada', i.gelada) order by i.id), '[]'::jsonb)
                  from itens_pedido i
                 where i.pedido_id = new.id)
    ))
  );
  return new;
end;
$$;
revoke execute on function registrar_evento_pedido() from public, anon, authenticated;

-- Gatilho adiado para o fim da transação: quando o pedido nasce, os itens ainda vão ser inseridos logo
-- depois na mesma transação (criar_pedido). Adiando, o documento do evento já sai com os itens.
drop trigger if exists pedidos_eventos on pedidos;
create constraint trigger pedidos_eventos after insert or update of status on pedidos
  deferrable initially deferred
  for each row execute function registrar_evento_pedido();

-- ---------------------------------------------------------------------
-- 3) Documentos do catálogo (fichas e esquemas por categoria)
-- ---------------------------------------------------------------------
update categorias set esquema_ficha = '[{"chave": "estilo", "rotulo": "Estilo"}, {"chave": "origem", "rotulo": "Origem"}, {"chave": "amargor", "rotulo": "Amargor"}, {"chave": "harmoniza", "rotulo": "Harmoniza com"}, {"chave": "puro_malte", "rotulo": "Puro malte"}, {"chave": "artesanal", "rotulo": "Artesanal"}, {"chave": "sem_alcool", "rotulo": "Sem álcool"}]'::jsonb where slug = 'cervejas';
update categorias set esquema_ficha = '[{"chave": "tipo", "rotulo": "Tipo"}, {"chave": "origem", "rotulo": "Origem"}, {"chave": "base", "rotulo": "Feito de"}, {"chave": "envelhecimento_anos", "rotulo": "Envelhecimento (anos)"}, {"chave": "sabor", "rotulo": "Sabor"}, {"chave": "drinks", "rotulo": "Vai bem em"}]'::jsonb where slug = 'destilados';
update categorias set esquema_ficha = '[{"chave": "tipo", "rotulo": "Tipo"}, {"chave": "uvas", "rotulo": "Uvas"}, {"chave": "pais", "rotulo": "País"}, {"chave": "regiao", "rotulo": "Região"}, {"chave": "linha", "rotulo": "Linha"}, {"chave": "docura", "rotulo": "Doçura"}, {"chave": "harmoniza", "rotulo": "Harmoniza com"}]'::jsonb where slug = 'vinhos';
update categorias set esquema_ficha = '[{"chave": "base", "rotulo": "Base"}, {"chave": "sabor", "rotulo": "Sabor"}]'::jsonb where slug = 'drinks-prontos';
update categorias set esquema_ficha = '[{"chave": "sabor", "rotulo": "Sabor"}, {"chave": "sem_acucar", "rotulo": "Sem açúcar"}]'::jsonb where slug = 'energeticos';
update categorias set esquema_ficha = '[{"chave": "sabor", "rotulo": "Sabor"}, {"chave": "sem_acucar", "rotulo": "Sem açúcar"}, {"chave": "usar_em", "rotulo": "Usar em"}]'::jsonb where slug = 'refrigerantes';
update categorias set esquema_ficha = '[{"chave": "tipo", "rotulo": "Tipo"}, {"chave": "formato", "rotulo": "Formato"}, {"chave": "peso_kg", "rotulo": "Peso (kg)"}, {"chave": "com_gas", "rotulo": "Com gás"}, {"chave": "unidades", "rotulo": "Unidades"}, {"chave": "uso", "rotulo": "Uso"}, {"chave": "sabor", "rotulo": "Sabor"}]'::jsonb where slug = 'gelo-carvao-agua';
update categorias set esquema_ficha = '[{"chave": "tipo", "rotulo": "Tipo"}, {"chave": "sabor", "rotulo": "Sabor"}, {"chave": "peso_g", "rotulo": "Peso (g)"}]'::jsonb where slug = 'snacks-chocolates';
update produtos set ficha = '{"estilo": "Premium Lager", "origem": "Holanda", "amargor": "médio", "harmoniza": ["petiscos", "frutos do mar"], "puro_malte": true}'::jsonb where slug = 'heineken-long-neck-330ml';
update produtos set ficha = '{"estilo": "Premium Lager", "origem": "Holanda", "amargor": "médio", "harmoniza": ["petiscos", "frutos do mar"], "puro_malte": true}'::jsonb where slug = 'heineken-lata-350ml-pack-12';
update produtos set ficha = '{"estilo": "Premium Lager", "origem": "Holanda", "amargor": "médio", "harmoniza": ["petiscos", "frutos do mar"], "puro_malte": true}'::jsonb where slug = 'heineken-lata-473ml';
update produtos set ficha = '{"estilo": "Premium Lager", "origem": "Holanda", "amargor": "médio", "harmoniza": ["petiscos", "frutos do mar"], "puro_malte": true}'::jsonb where slug = 'heineken-garrafa-600ml';
update produtos set ficha = '{"estilo": "Lager sem álcool", "origem": "Holanda", "amargor": "baixo", "harmoniza": ["saladas", "petiscos"], "puro_malte": true, "sem_alcool": true}'::jsonb where slug = 'heineken-zero-long-neck-330ml';
update produtos set ficha = '{"estilo": "Lager", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"]}'::jsonb where slug = 'brahma-duplo-malte-lata-269ml';
update produtos set ficha = '{"estilo": "American Lager", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"]}'::jsonb where slug = 'skol-pilsen-lata-269ml';
update produtos set ficha = '{"estilo": "Pilsen", "origem": "Brasil", "amargor": "médio", "harmoniza": ["feijoada", "torresmo"]}'::jsonb where slug = 'original-600ml-retornavel';
update produtos set ficha = '{"estilo": "Premium Lager", "origem": "Bélgica", "amargor": "médio", "harmoniza": ["queijos", "massas"], "puro_malte": true}'::jsonb where slug = 'stella-artois-lata-350ml';
update produtos set ficha = '{"estilo": "Pale Lager", "origem": "México", "amargor": "baixo", "harmoniza": ["comida mexicana", "frutos do mar"]}'::jsonb where slug = 'corona-extra-long-neck-330ml';
update produtos set ficha = '{"estilo": "Munich Helles", "origem": "Alemanha", "amargor": "médio", "harmoniza": ["salsichas", "joelho de porco"], "puro_malte": true}'::jsonb where slug = 'spaten-lata-350ml';
update produtos set ficha = '{"estilo": "American Lager", "origem": "Estados Unidos", "amargor": "baixo", "harmoniza": ["hambúrguer", "pizza"]}'::jsonb where slug = 'budweiser-long-neck-330ml';
update produtos set ficha = '{"estilo": "Lager", "origem": "Holanda", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"], "puro_malte": true}'::jsonb where slug = 'amstel-lata-350ml';
update produtos set ficha = '{"estilo": "Lager", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"]}'::jsonb where slug = 'brahma-chopp-lata-350ml';
update produtos set ficha = '{"estilo": "Pilsen", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"]}'::jsonb where slug = 'itaipava-lata-350ml';
update produtos set ficha = '{"estilo": "Lager não filtrada", "origem": "Brasil", "amargor": "médio", "harmoniza": ["queijos", "embutidos"], "puro_malte": true}'::jsonb where slug = 'eisenbahn-unfiltered-lata-350ml';
update produtos set ficha = '{"estilo": "Light Lager", "origem": "Estados Unidos", "amargor": "baixo", "harmoniza": ["saladas", "grelhados"]}'::jsonb where slug = 'michelob-ultra-long-neck-330ml';
update produtos set ficha = '{"estilo": "Lager", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"], "puro_malte": true}'::jsonb where slug = 'petra-puro-malte-lata-350ml';
update produtos set ficha = '{"estilo": "Lager", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"], "puro_malte": true}'::jsonb where slug = 'devassa-puro-malte-lata-350ml';
update produtos set ficha = '{"estilo": "Pilsen", "origem": "Brasil", "amargor": "médio", "harmoniza": ["petiscos", "churrasco"], "puro_malte": true}'::jsonb where slug = 'bohemia-puro-malte-lata-350ml';
update produtos set ficha = '{"estilo": "Wheat Ale com mel", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["sobremesas", "queijos suaves"], "artesanal": true}'::jsonb where slug = 'colorado-appia-long-neck-355ml';
update produtos set ficha = '{"estilo": "Lager", "origem": "Brasil", "amargor": "médio", "harmoniza": ["petiscos", "churrasco"], "artesanal": true, "puro_malte": true}'::jsonb where slug = 'colorado-ribeirao-lager-long-neck-355ml';
update produtos set ficha = '{"estilo": "Golden Ale", "origem": "Brasil", "amargor": "médio", "harmoniza": ["aves", "queijos"], "artesanal": true}'::jsonb where slug = 'baden-baden-golden-ale-600ml';
update produtos set ficha = '{"estilo": "Amber Lager", "origem": "Argentina", "amargor": "médio", "harmoniza": ["carnes vermelhas", "churrasco"], "puro_malte": true}'::jsonb where slug = 'patagonia-amber-lager-long-neck-355ml';
update produtos set ficha = '{"estilo": "Lager", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"], "puro_malte": true}'::jsonb where slug = 'imperio-puro-malte-lata-350ml';
update produtos set ficha = '{"estilo": "American Lager", "origem": "Brasil", "amargor": "baixo", "harmoniza": ["petiscos", "churrasco"]}'::jsonb where slug = 'skol-litrao-1l-retornavel';
update produtos set ficha = '{"tipo": "Vodka", "origem": "Brasil", "base": "cereais", "drinks": ["caipiroska", "moscow mule"], "destilacoes": 3}'::jsonb where slug = 'vodka-smirnoff-998ml';
update produtos set ficha = '{"tipo": "Vodka", "origem": "Suécia", "base": "trigo", "drinks": ["cosmopolitan", "caipiroska"]}'::jsonb where slug = 'vodka-absolut-1l';
update produtos set ficha = '{"tipo": "Vodka saborizada", "origem": "Suécia", "base": "trigo", "drinks": ["cosmopolitan", "vodka tônica"], "sabor": "limão"}'::jsonb where slug = 'vodka-absolut-citron-1l';
update produtos set ficha = '{"tipo": "Vodka", "origem": "França", "base": "trigo", "drinks": ["martini", "vodka tônica"]}'::jsonb where slug = 'vodka-grey-goose-1l';
update produtos set ficha = '{"tipo": "Vodka", "origem": "Holanda", "base": "trigo", "drinks": ["martini", "bloody mary"]}'::jsonb where slug = 'vodka-ketel-one-1l';
update produtos set ficha = '{"tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos", "drinks": ["whisky com gelo", "highball"]}'::jsonb where slug = 'whisky-johnnie-walker-red-label-1l';
update produtos set ficha = '{"tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos", "drinks": ["whisky com gelo", "old fashioned"], "envelhecimento_anos": 12}'::jsonb where slug = 'whisky-johnnie-walker-black-label-1l';
update produtos set ficha = '{"tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos", "drinks": ["whisky com gelo"], "envelhecimento_anos": 12}'::jsonb where slug = 'whisky-chivas-regal-12-anos-1l';
update produtos set ficha = '{"tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos", "drinks": ["whisky com energético", "highball"]}'::jsonb where slug = 'whisky-white-horse-1l';
update produtos set ficha = '{"tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos", "drinks": ["whisky com gelo"], "envelhecimento_anos": 12}'::jsonb where slug = 'whisky-old-parr-12-anos-1l';
update produtos set ficha = '{"tipo": "Gin London Dry", "origem": "Inglaterra", "base": "grãos", "drinks": ["gin tônica", "negroni"]}'::jsonb where slug = 'gin-tanqueray-london-dry-750ml';
update produtos set ficha = '{"tipo": "Gin London Dry", "origem": "Inglaterra", "base": "grãos", "drinks": ["gin tônica", "negroni"]}'::jsonb where slug = 'gin-beefeater-london-dry-750ml';
update produtos set ficha = '{"tipo": "Gin London Dry", "origem": "Inglaterra", "base": "grãos", "drinks": ["gin tônica"]}'::jsonb where slug = 'gin-bombay-sapphire-750ml';
update produtos set ficha = '{"tipo": "Cachaça", "origem": "Brasil", "base": "cana-de-açúcar", "drinks": ["caipirinha"]}'::jsonb where slug = 'cachaca-51-965ml';
update produtos set ficha = '{"tipo": "Cachaça", "origem": "Brasil", "base": "cana-de-açúcar", "drinks": ["caipirinha"]}'::jsonb where slug = 'cachaca-velho-barreiro-700ml';
update produtos set ficha = '{"tipo": "Cachaça", "origem": "Brasil", "base": "cana-de-açúcar", "drinks": ["caipirinha", "batida"], "envelhecida": true}'::jsonb where slug = 'cachaca-leblon-750ml';
update produtos set ficha = '{"tipo": "Licor de ervas", "origem": "Alemanha", "base": "ervas e especiarias", "drinks": ["shot gelado", "jägerbomb"]}'::jsonb where slug = 'jagermeister-700ml';
update produtos set ficha = '{"tipo": "Tequila", "origem": "México", "base": "agave", "drinks": ["margarita", "shot com sal e limão"]}'::jsonb where slug = 'tequila-jose-cuervo-especial-750ml';
update produtos set ficha = '{"tipo": "Rum branco", "origem": "Porto Rico", "base": "cana-de-açúcar", "drinks": ["mojito", "cuba libre"]}'::jsonb where slug = 'rum-bacardi-carta-blanca-980ml';
update produtos set ficha = '{"tipo": "Bitter", "origem": "Itália", "base": "ervas e frutas", "drinks": ["negroni", "spritz"]}'::jsonb where slug = 'campari-998ml';
update produtos set ficha = '{"tipo": "Licor", "origem": "Espanha", "base": "frutas e baunilha", "drinks": ["licor 43 com café", "on the rocks"]}'::jsonb where slug = 'licor-43-700ml';
update produtos set ficha = '{"tipo": "Licor de creme", "origem": "Irlanda", "base": "creme e whiskey", "drinks": ["on the rocks", "com café"]}'::jsonb where slug = 'licor-baileys-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Merlot"], "pais": "Chile", "docura": "seco", "harmoniza": ["massas", "carnes"], "linha": "Reserva"}'::jsonb where slug = 'casillero-del-diablo-reserva-merlot-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Bordô", "Isabel"], "pais": "Brasil", "docura": "suave", "harmoniza": ["sobremesas", "petiscos"]}'::jsonb where slug = 'pergola-tinto-suave-1l';
update produtos set ficha = '{"tipo": "espumante", "uvas": ["Chardonnay", "Pinot Noir"], "pais": "Brasil", "docura": "brut", "harmoniza": ["frutos do mar", "aperitivos"]}'::jsonb where slug = 'chandon-brut-750ml';
update produtos set ficha = '{"tipo": "espumante rosé", "uvas": ["Pinot Noir", "Chardonnay"], "pais": "Brasil", "docura": "brut", "harmoniza": ["salmão", "frutas vermelhas"]}'::jsonb where slug = 'chandon-brut-rose-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Cabernet Sauvignon"], "pais": "Chile", "docura": "seco", "harmoniza": ["carnes vermelhas"], "linha": "Reserva"}'::jsonb where slug = 'santa-emiliana-reserva-cabernet-sauvignon-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Merlot"], "pais": "Chile", "docura": "seco", "harmoniza": ["massas", "aves"], "linha": "Reserva"}'::jsonb where slug = 'vina-dalbosco-reserva-merlot-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Cabernet Sauvignon"], "pais": "Chile", "docura": "seco", "harmoniza": ["carnes vermelhas", "queijos curados"], "linha": "Gran Reserva"}'::jsonb where slug = 'los-vascos-cromas-gran-reserva-cabernet-sauvignon-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Syrah", "Cabernet Sauvignon"], "pais": "Chile", "docura": "seco", "harmoniza": ["churrasco", "cordeiro"], "linha": "Gran Reserva"}'::jsonb where slug = 'toro-de-piedra-gran-reserva-syrah-cabernet-750ml';
update produtos set ficha = '{"tipo": "espumante", "uvas": ["Chardonnay"], "pais": "Chile", "docura": "brut", "harmoniza": ["aperitivos"]}'::jsonb where slug = 'espumante-francisco-de-aguirre-vfa-brut-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Cabernet Sauvignon"], "pais": "Chile", "docura": "seco", "harmoniza": ["carnes", "massas"]}'::jsonb where slug = 'santa-helena-reservado-cabernet-sauvignon-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Cabernet Sauvignon"], "pais": "Chile", "docura": "seco", "harmoniza": ["carnes", "massas"]}'::jsonb where slug = 'concha-y-toro-reservado-cabernet-sauvignon-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Cabernet Sauvignon", "Merlot"], "pais": "Brasil", "docura": "seco", "harmoniza": ["massas", "carnes"]}'::jsonb where slug = 'miolo-selecao-cabernet-sauvignon-merlot-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Castelão", "Trincadeira", "Aragonez"], "pais": "Portugal", "docura": "seco", "harmoniza": ["bacalhau", "carnes"]}'::jsonb where slug = 'periquita-tinto-750ml';
update produtos set ficha = '{"tipo": "espumante", "uvas": ["Chardonnay", "Riesling Itálico"], "pais": "Brasil", "docura": "brut", "harmoniza": ["aperitivos", "frutos do mar"]}'::jsonb where slug = 'espumante-salton-brut-750ml';
update produtos set ficha = '{"tipo": "branco", "uvas": ["Loureiro", "Arinto", "Trajadura"], "pais": "Portugal", "docura": "seco", "harmoniza": ["peixes", "saladas"], "regiao": "Vinho Verde"}'::jsonb where slug = 'casal-garcia-vinho-verde-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Malbec"], "pais": "Argentina", "docura": "seco", "harmoniza": ["carnes vermelhas", "churrasco"], "regiao": "Mendoza"}'::jsonb where slug = 'trapiche-malbec-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Malbec"], "pais": "Argentina", "docura": "seco", "harmoniza": ["carnes vermelhas", "churrasco"], "regiao": "Mendoza"}'::jsonb where slug = 'alamos-malbec-750ml';
update produtos set ficha = '{"tipo": "tinto", "uvas": ["Bordô", "Isabel"], "pais": "Brasil", "docura": "suave", "harmoniza": ["sobremesas", "petiscos"]}'::jsonb where slug = 'quinta-do-morgado-tinto-suave-750ml';
update produtos set ficha = '{"base": "vodka", "sabor": "limão"}'::jsonb where slug = 'smirnoff-ice-long-neck-275ml';
update produtos set ficha = '{"base": "vodka", "sabor": "limão"}'::jsonb where slug = 'smirnoff-ice-lata-269ml';
update produtos set ficha = '{"base": "destilado + bebida mista", "sabor": "frutas vermelhas"}'::jsonb where slug = 'beats-senses-lata-269ml';
update produtos set ficha = '{"base": "destilado + bebida mista", "sabor": "limão (caipirinha)"}'::jsonb where slug = 'skol-beats-caipi-lata-269ml';
update produtos set ficha = '{"base": "destilado + bebida mista", "sabor": "gin tônica"}'::jsonb where slug = 'skol-beats-gt-lata-269ml';
update produtos set ficha = '{"base": "destilado + bebida mista", "sabor": "frutas vermelhas"}'::jsonb where slug = 'beats-red-mix-lata-269ml';
update produtos set ficha = '{"base": "cachaça", "sabor": "frutas"}'::jsonb where slug = '51-ice-balada-275ml';
update produtos set ficha = '{"base": "vodka", "sabor": "limão"}'::jsonb where slug = 'absolut-vodka-sprite-lata-269ml';
update produtos set ficha = '{"base": "rum", "sabor": "mate, guaraná e limão"}'::jsonb where slug = 'xeque-mate-355ml';
update produtos set ficha = '{"base": "vinho composto", "sabor": "catuaba"}'::jsonb where slug = 'catuaba-selvagem-1l';
update produtos set ficha = '{"sabor": "tradicional", "sem_acucar": false}'::jsonb where slug = 'red-bull-250ml';
update produtos set ficha = '{"sabor": "frutas tropicais", "sem_acucar": false}'::jsonb where slug = 'red-bull-tropical-250ml';
update produtos set ficha = '{"sabor": "tradicional", "sem_acucar": true}'::jsonb where slug = 'red-bull-sugarfree-250ml';
update produtos set ficha = '{"sabor": "melancia", "sem_acucar": false}'::jsonb where slug = 'red-bull-melancia-250ml';
update produtos set ficha = '{"sabor": "tradicional", "sem_acucar": false}'::jsonb where slug = 'monster-energy-473ml';
update produtos set ficha = '{"sabor": "cítrico", "sem_acucar": true}'::jsonb where slug = 'monster-energy-ultra-lata-473ml';
update produtos set ficha = '{"sabor": "manga", "sem_acucar": true}'::jsonb where slug = 'monster-ultra-fiesta-mango-473ml';
update produtos set ficha = '{"sabor": "frutas tropicais", "sem_acucar": false}'::jsonb where slug = 'monster-pipeline-punch-473ml';
update produtos set ficha = '{"sabor": "tradicional", "sem_acucar": false}'::jsonb where slug = 'tnt-energy-drink-lata-473ml';
update produtos set ficha = '{"sabor": "tradicional", "sem_acucar": false}'::jsonb where slug = 'burn-energy-drink-lata-260ml';
update produtos set ficha = '{"sabor": "tradicional", "sem_acucar": false}'::jsonb where slug = 'fusion-energy-drink-1l';
update produtos set ficha = '{"sabor": "tradicional", "sem_acucar": false}'::jsonb where slug = 'baly-energy-drink-2l';
update produtos set ficha = '{"sabor": "cola", "sem_acucar": false}'::jsonb where slug = 'coca-cola-2-5l';
update produtos set ficha = '{"sabor": "cola", "sem_acucar": false}'::jsonb where slug = 'coca-cola-lata-310ml';
update produtos set ficha = '{"sabor": "cola", "sem_acucar": false}'::jsonb where slug = 'coca-cola-600ml';
update produtos set ficha = '{"sabor": "cola", "sem_acucar": true}'::jsonb where slug = 'coca-cola-sem-acucar-2-5l';
update produtos set ficha = '{"sabor": "cola", "sem_acucar": false}'::jsonb where slug = 'pepsi-2l';
update produtos set ficha = '{"sabor": "cola", "sem_acucar": true}'::jsonb where slug = 'pepsi-black-lata-350ml';
update produtos set ficha = '{"sabor": "guaraná", "sem_acucar": false}'::jsonb where slug = 'guarana-antarctica-lata-269ml';
update produtos set ficha = '{"sabor": "guaraná", "sem_acucar": false}'::jsonb where slug = 'guarana-antarctica-lata-350ml';
update produtos set ficha = '{"sabor": "guaraná", "sem_acucar": false}'::jsonb where slug = 'guarana-antarctica-2l';
update produtos set ficha = '{"sabor": "guaraná", "sem_acucar": false}'::jsonb where slug = 'kuat-guarana-2l';
update produtos set ficha = '{"sabor": "limão", "sem_acucar": false}'::jsonb where slug = 'sprite-lata-350ml';
update produtos set ficha = '{"sabor": "limão", "sem_acucar": false}'::jsonb where slug = 'sprite-2l';
update produtos set ficha = '{"sabor": "laranja", "sem_acucar": false}'::jsonb where slug = 'fanta-laranja-lata-350ml';
update produtos set ficha = '{"sabor": "uva", "sem_acucar": false}'::jsonb where slug = 'fanta-uva-lata-350ml';
update produtos set ficha = '{"sabor": "tônica", "sem_acucar": false, "usar_em": ["gin tônica"]}'::jsonb where slug = 'agua-tonica-antarctica-lata-350ml';
update produtos set ficha = '{"sabor": "tônica", "sem_acucar": false, "usar_em": ["gin tônica"]}'::jsonb where slug = 'schweppes-agua-tonica-lata-350ml';
update produtos set ficha = '{"sabor": "citrus", "sem_acucar": false}'::jsonb where slug = 'schweppes-citrus-lata-350ml';
update produtos set ficha = '{"sabor": "limão", "sem_acucar": true}'::jsonb where slug = 'h2oh-limoneto-500ml';
update produtos set ficha = '{"tipo": "água mineral", "com_gas": false}'::jsonb where slug = 'agua-mineral-minalba-510ml';
update produtos set ficha = '{"tipo": "água mineral", "com_gas": true}'::jsonb where slug = 'agua-mineral-minalba-com-gas-300ml';
update produtos set ficha = '{"tipo": "água mineral", "com_gas": false}'::jsonb where slug = 'agua-mineral-crystal-1-5l';
update produtos set ficha = '{"tipo": "água mineral", "com_gas": false}'::jsonb where slug = 'agua-mineral-crystal-500ml';
update produtos set ficha = '{"tipo": "água mineral", "com_gas": true}'::jsonb where slug = 'agua-com-gas-crystal-500ml';
update produtos set ficha = '{"tipo": "gelo", "formato": "cubos", "peso_kg": 5}'::jsonb where slug = 'gelo-em-cubos-5kg';
update produtos set ficha = '{"tipo": "gelo", "formato": "cubos", "peso_kg": 10}'::jsonb where slug = 'gelo-em-cubos-10kg';
update produtos set ficha = '{"tipo": "gelo", "formato": "triturado", "peso_kg": 2}'::jsonb where slug = 'gelo-triturado-2kg';
update produtos set ficha = '{"tipo": "carvão", "peso_kg": 3, "uso": "churrasco"}'::jsonb where slug = 'carvao-vegetal-3kg';
update produtos set ficha = '{"tipo": "carvão", "peso_kg": 5, "uso": "churrasco"}'::jsonb where slug = 'carvao-vegetal-5kg';
update produtos set ficha = '{"tipo": "descartável", "unidades": 50}'::jsonb where slug = 'copo-descartavel-300ml-50-un';
update produtos set ficha = '{"tipo": "descartável", "unidades": 50}'::jsonb where slug = 'guardanapo-de-papel-50-un';
update produtos set ficha = '{"tipo": "água de coco"}'::jsonb where slug = 'agua-de-coco-sococo-1l';
update produtos set ficha = '{"tipo": "água de coco"}'::jsonb where slug = 'agua-de-coco-kero-coco-1l';
update produtos set ficha = '{"tipo": "isotônico", "sabor": "tangerina"}'::jsonb where slug = 'gatorade-tangerina-500ml';
update produtos set ficha = '{"tipo": "salgadinho", "sabor": "queijo nacho", "peso_g": 120}'::jsonb where slug = 'doritos-queijo-nacho-120g';
update produtos set ficha = '{"tipo": "batata chips", "sabor": "original", "peso_g": 115}'::jsonb where slug = 'ruffles-original-115g';
update produtos set ficha = '{"tipo": "batata chips", "sabor": "cebola e salsa", "peso_g": 115}'::jsonb where slug = 'ruffles-cebola-e-salsa-115g';
update produtos set ficha = '{"tipo": "batata chips", "sabor": "original", "peso_g": 104}'::jsonb where slug = 'pringles-original-104g';
update produtos set ficha = '{"tipo": "batata chips", "sabor": "creme e cebola", "peso_g": 104}'::jsonb where slug = 'pringles-creme-e-cebola-104g';
update produtos set ficha = '{"tipo": "amendoim", "sabor": "cebola e salsa", "peso_g": 120}'::jsonb where slug = 'amendoim-crocante-dori-pettiz-cebola-e-salsa-120g';
update produtos set ficha = '{"tipo": "salgadinho", "sabor": "requeijão", "peso_g": 160}'::jsonb where slug = 'cheetos-160g';
update produtos set ficha = '{"tipo": "salgadinho", "sabor": "presunto", "peso_g": 140}'::jsonb where slug = 'fandangos-presunto-140g';
update produtos set ficha = '{"tipo": "salgadinho", "sabor": "cebola", "peso_g": 91}'::jsonb where slug = 'cebolitos-91g';
update produtos set ficha = '{"tipo": "salgadinho", "sabor": "pimenta mexicana", "peso_g": 70}'::jsonb where slug = 'torcida-pimenta-mexicana-70g';
update produtos set ficha = '{"tipo": "chocolate", "sabor": "chocolate branco", "peso_g": 80}'::jsonb where slug = 'chocolate-lacta-laka-80g';
update produtos set ficha = '{"tipo": "chocolate", "sabor": "ao leite", "peso_g": 80}'::jsonb where slug = 'chocolate-lacta-ao-leite-80g';
update produtos set ficha = '{"tipo": "chocolate", "sabor": "meio amargo", "peso_g": 41.5}'::jsonb where slug = 'kitkat-dark-41-5g';
update produtos set ficha = '{"tipo": "chocolate", "sabor": "ao leite", "peso_g": 140}'::jsonb where slug = 'bis-ao-leite-140g';
update produtos set ficha = '{"tipo": "chocolate", "sabor": "ao leite", "peso_g": 45}'::jsonb where slug = 'bis-xtra-ao-leite-45g';
update produtos set ficha = '{"tipo": "bombom", "sabor": "ao leite", "peso_g": 20}'::jsonb where slug = 'sonho-de-valsa-20g';
update produtos set ficha = '{"tipo": "bombom", "sabor": "chocolate branco", "peso_g": 20}'::jsonb where slug = 'ouro-branco-20g';
update produtos set ficha = '{"tipo": "chocolate", "sabor": "amendoim", "peso_g": 45}'::jsonb where slug = 'snickers-45g';
update produtos set ficha = '{"tipo": "bala", "sabor": "mentol", "peso_g": 28}'::jsonb where slug = 'halls-mentol-28g';
update produtos set ficha = '{"tipo": "bala", "sabor": "extra forte", "peso_g": 28}'::jsonb where slug = 'halls-extra-forte-28g';
update produtos set ficha = '{"tipo": "bala", "sabor": "menta", "peso_g": 37.5}'::jsonb where slug = 'mentos-menta-37-5g';
update produtos set ficha = '{"tipo": "chiclete", "sabor": "menta", "peso_g": 25.2}'::jsonb where slug = 'trident-menta-25-2g';
update produtos set ficha = '{"estilo": "German Pilsner", "origem": "Alemanha", "amargor": "médio", "harmoniza": ["salsichas", "petiscos"], "puro_malte": true}'::jsonb where slug = 'becks-long-neck-330ml';
update produtos set ficha = '{"tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos", "drinks": ["whisky com gelo"], "envelhecimento_anos": 12}'::jsonb where slug = 'whisky-buchanans-deluxe-12-anos-1l';
update produtos set ficha = '{"tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos", "drinks": ["highball", "whisky com energético"]}'::jsonb where slug = 'whisky-ballantines-finest-1l';
update produtos set ficha = '{"tipo": "Licor de whiskey com mel", "origem": "Estados Unidos", "base": "Tennessee whiskey e mel", "drinks": ["on the rocks", "com limão"], "sabor": "mel"}'::jsonb where slug = 'whiskey-jack-daniels-tennessee-honey-1l';
update produtos set ficha = '{"tipo": "Gin London Dry", "origem": "Inglaterra", "base": "grãos", "drinks": ["gin tônica"]}'::jsonb where slug = 'gin-gordons-london-dry-750ml';
update produtos set ficha = '{"base": "gin", "sabor": "gin tônica"}'::jsonb where slug = 'gordons-gin-tonica-lata-269ml';
update produtos set ficha = '{"base": "whiskey", "sabor": "whiskey com cola"}'::jsonb where slug = 'jack-daniels-coca-cola-lata-350ml';
