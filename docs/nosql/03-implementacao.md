# 03 — Implementação

Toda a implementação está na migração [`20261202000011_modelo_documental.sql`](../../supabase/migrations/20261202000011_modelo_documental.sql). Ela é idempotente: pode ser executada de novo sem efeito colateral.

## 1. Armazenamento

### Coleção de fichas

```sql
alter table produtos add column ficha jsonb not null default '{}'::jsonb;
alter table produtos add constraint produtos_ficha_objeto check (jsonb_typeof(ficha) = 'object');

alter table categorias add column esquema_ficha jsonb not null default '[]'::jsonb;

-- índice invertido: cada par chave/valor do documento aponta para os produtos que o contêm
create index produtos_ficha_gin on produtos using gin (ficha jsonb_path_ops);
```

A carga inicial grava **150 documentos** (um por produto do catálogo) e **8 esquemas** (um por categoria). A fonte é [`supabase/fichas.json`](../../supabase/fichas.json), usada pela migração (banco em produção) e pelo gerador do *seed* [`scripts/gerar-seed.mjs`](../../scripts/gerar-seed.mjs) (bancos novos de desenvolvimento e teste).

### Coleção de eventos

```sql
create table eventos (
  id         bigint generated always as identity primary key,
  tenant_id  uuid not null references tenants(id) on delete cascade,
  loja_id    uuid references lojas(id) on delete set null,
  tipo       text not null,                       -- pedido.criado | pedido.status
  documento  jsonb not null check (jsonb_typeof(documento) = 'object'),
  criado_em  timestamptz not null default now()
);
create index eventos_loja_data     on eventos (loja_id, criado_em desc);
create index eventos_documento_gin on eventos using gin (documento jsonb_path_ops);
```

Os documentos são escritos por um **gatilho** em `pedidos` (`registrar_evento_pedido`), sempre que um pedido nasce ou muda de status. O gatilho é **adiado para o fim da transação** (`deferrable initially deferred`): quando o pedido é criado, os itens e o total são gravados logo em seguida, na mesma transação, e o documento só é montado depois disso, já completo.

```sql
create constraint trigger pedidos_eventos after insert or update of status on pedidos
  deferrable initially deferred
  for each row execute function registrar_evento_pedido();
```

O documento é montado com as funções JSON do Postgres (`jsonb_build_object`, `jsonb_agg`, `jsonb_strip_nulls`).

### Segurança

| Coleção | Leitura | Escrita |
|---|---|---|
| `produtos.ficha` | Pública para produtos ativos (mesma política de RLS da vitrine) | Só a matriz (política `produtos_gestao`) |
| `eventos` | Só a equipe da própria loja ou a matriz (`pode_na_loja(loja_id)`) | Ninguém pela API; só o gatilho (`security definer`) |

## 2. Recuperação

### Busca por conteúdo do documento

```sql
create function produtos_por_ficha(p_tenant text, p_filtro jsonb, p_categoria text default null)
returns setof produtos language sql stable as $$
  select p.* from produtos p
    join tenants t on t.id = p.tenant_id and t.slug = p_tenant
    left join categorias c on c.id = p.categoria_id
   where p.ativo
     and p.ficha @> coalesce(p_filtro, '{}'::jsonb)      -- "o documento contém o filtro"
     and (p_categoria is null or c.slug = p_categoria)
   order by p.nome;
$$;
```

### Agregação (facetas)

`facetas_ficha(tenant, categoria)` percorre os documentos da categoria, abre cada par chave/valor (`jsonb_each`), "desenrola" as listas (`jsonb_array_elements`) e conta. Cada linha já devolve o **filtro pronto** para a busca:

| chave | valor | total | filtro |
|---|---|---:|---|
| pais | Chile | 8 | `{"pais": "Chile"}` |
| pais | Argentina | 2 | `{"pais": "Argentina"}` |
| uvas | Cabernet Sauvignon | 6 | `{"uvas": ["Cabernet Sauvignon"]}` |
| tipo | tinto | 13 | `{"tipo": "tinto"}` |

### Equivalência com um banco de documentos (MongoDB)

| Operação | PostgreSQL JSONB (implementado) | MongoDB (equivalente) |
|---|---|---|
| Documentos que contêm um campo | `where ficha @> '{"pais":"Chile"}'` | `find({ pais: "Chile" })` |
| Valor dentro de lista | `where ficha @> '{"uvas":["Malbec"]}'` | `find({ uvas: "Malbec" })` |
| Booleano | `where ficha @> '{"sem_acucar":true}'` | `find({ sem_acucar: true })` |
| Documento tem a chave | `where ficha ? 'envelhecimento_anos'` | `find({ envelhecimento_anos: { $exists: true } })` |
| Ler um campo | `ficha->>'pais'` | projeção `{ pais: 1 }` |
| Acrescentar campo | `update … set ficha = ficha \|\| '{"premiacao":"Ouro"}'` | `updateOne(…, { $set: { premiacao: "Ouro" } })` |
| Facetas | `jsonb_each` + `jsonb_array_elements` + `group by` | `aggregate([{ $unwind }, { $group }])` |
| Índice em campos internos | `gin (ficha jsonb_path_ops)` | índice *multikey* / *wildcard* |
| Item dentro de lista de objetos | `documento @> '{"itens":[{"nome":"Heineken Long Neck 330ml"}]}'` | `find({ "itens.nome": "Heineken Long Neck 330ml" })` |

## 3. API REST

As funções e a coleção de eventos são expostas automaticamente pelo PostgREST (Supabase) e documentadas no Swagger ([`docs/api/openapi.json`](../api/openapi.json), grupo **Documental (NoSQL)**; Swagger UI em `/api-docs/`).

| Rota | Uso | Exemplo de corpo |
|---|---|---|
| `POST /rest/v1/rpc/produtos_por_ficha` | Busca pelo conteúdo da ficha | `{"p_tenant":"loja-modelo","p_filtro":{"uvas":["Malbec"]},"p_categoria":"vinhos"}` |
| `POST /rest/v1/rpc/facetas_ficha` | Facetas de uma categoria | `{"p_tenant":"loja-modelo","p_categoria":"vinhos"}` |
| `GET /rest/v1/eventos?documento=cs.{"canal":"site"}` | Log de eventos filtrado por conteúdo (`cs` = contém) | — (exige login; RLS por loja) |

## 4. Uso na aplicação

[`src/lib/ficha.ts`](../../src/lib/ficha.ts) concentra o acesso:

- `linhasDaFicha(produto)` lê o documento e o esquema da categoria e devolve as linhas da **ficha técnica**, na ordem do esquema. Campos extras aparecem no fim.
- `facetasDaCategoria(categoria)` chama `facetas_ficha` e devolve os filtros úteis (de 2 a 16 opções por campo).
- `slugsPorFicha(filtro, categoria)` chama `produtos_por_ficha` e devolve os produtos que atendem ao filtro.

Telas:

- **Categoria** (`/categoria/vinhos`): linhas de filtros (Tipo, País, Região, Uvas, Doçura...) geradas a partir dos documentos. Ao tocar num filtro, a URL recebe o documento de busca (`?f={"pais":"Argentina"}`) e a lista mostra só o que a ficha contém, respeitando o estoque da filial escolhida.
- **Produto** (`/produto/alamos-malbec-750ml`): seção **Ficha técnica** com os campos do documento.

Sem o Supabase configurado (modo demonstração local), a mesma lógica roda sobre [`supabase/fichas.json`](../../supabase/fichas.json), com uma função de contenção equivalente ao operador `@>`.

## 5. Como aplicar em produção

1. Abrir o SQL Editor do Supabase.
2. Colar e executar o conteúdo de `supabase/migrations/20261202000011_modelo_documental.sql`.
3. Conferir: `select count(*) from produtos where ficha <> '{}';` deve retornar 150.

Até a migração rodar, o site continua funcionando: a ficha técnica e os filtros simplesmente não aparecem.
