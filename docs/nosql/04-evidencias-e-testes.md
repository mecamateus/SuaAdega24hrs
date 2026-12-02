# 04 — Evidências e testes

## 1. Testes automatizados

Todos rodam no CI (GitHub Actions) a cada *push*, contra um PostgreSQL criado do zero com todas as migrações e o catálogo completo.

### Banco de dados — [`tests/db/documental.test.mjs`](../../tests/db/documental.test.mjs) (11 casos)

| # | Caso | O que comprova |
|---|---|---|
| 1 | Todo produto ativo do catálogo tem uma ficha documental | Carga dos 150 documentos |
| 2 | Cada categoria guarda campos diferentes, sem colunas vazias | Esquema flexível: vinho tem `uvas`/`pais`, cerveja tem `estilo`/`amargor` e não tem `uvas` |
| 3 | Busca por conteúdo do documento (operador `@>`) | Campo simples (`pais`), valor dentro de lista (`uvas`) e booleano (`sem_acucar`) |
| 4 | A busca por documento usa o índice GIN | Plano de execução contém `produtos_ficha_gin` |
| 5 | Facetas agregam os valores da ficha e desenrolam as listas | Agregação: Argentina = 2, cada uva da lista conta separado |
| 6 | Um campo novo entra sem migração | Grava `premiacao` e encontra pela busca, sem `alter table` |
| 7 | A ficha precisa ser um objeto | Lista ou texto são recusados pela restrição |
| 8 | O visitante anônimo consulta a ficha pela API pública | Permissão de leitura para a vitrine |
| 9 | Cada pedido gera um documento com o retrato do pedido e seus itens | Gatilho grava `pedido.criado` com itens e total final |
| 10 | Mudança de status gera novo documento com o status anterior | Evento `pedido.status` com `pendente → confirmado` |
| 11 | Eventos seguem o isolamento entre filiais e não são graváveis pela API | RLS: gerente da Savassi não vê a Pampulha; anônimo não lê nem grava |

Resultado da execução:

```
▶ Ficha do produto (documento)
  ✔ todo produto ativo do catálogo tem uma ficha documental
  ✔ cada categoria guarda campos diferentes, sem colunas vazias
  ✔ busca por conteúdo do documento (operador @>)
  ✔ a busca por documento usa o índice GIN
  ✔ facetas agregam os valores da ficha e desenrolam as listas
  ✔ um campo novo entra sem migração (esquema flexível)
  ✔ a ficha precisa ser um objeto: lista ou texto são recusados
  ✔ o visitante anônimo consulta a ficha pela API pública
▶ Log de eventos (coleção de documentos)
  ✔ cada pedido gera um documento com o retrato do pedido e seus itens
  ✔ mudança de status gera novo documento com o status anterior
  ✔ eventos seguem o isolamento entre filiais e não são graváveis pela API
ℹ tests 24  ℹ pass 24  ℹ fail 0      (11 novos + 13 regras de negócio já existentes)
```

### API REST — [`tests/api/casos.mjs`](../../tests/api/casos.mjs) (3 casos novos)

| Caso | Rota |
|---|---|
| Busca pelo conteúdo do documento devolve só vinhos com Malbec na lista de uvas | `POST /rpc/produtos_por_ficha` |
| Facetas trazem país = Chile com contagem | `POST /rpc/facetas_ficha` |
| Log de eventos é privado: sem login não devolve nada | `GET /eventos` |

Os casos também conferem se a rota está documentada na especificação OpenAPI.

### Interface — [`tests/e2e/loja.spec.ts`](../../tests/e2e/loja.spec.ts) (Playwright)

**"filtro pela ficha técnica (documento JSONB) e ficha na página do produto"**: abre `/categoria/vinhos`, toca no filtro **Argentina**, confere "2 produtos", abre o Alamos Malbec e confere a ficha técnica com "Malbec" e "Mendoza".

## 2. Plano de execução e desempenho

Medição feita no banco de testes com **50.150 documentos** (150 do catálogo + 50.000 gerados para carga).

**Com o índice GIN** (plano escolhido pelo PostgreSQL):

```
Bitmap Heap Scan on produtos  (actual time=3.284..3.286 rows=2 loops=1)
  Recheck Cond: (ficha @> '{"pais": "Argentina"}'::jsonb)
  ->  Bitmap Index Scan on produtos_ficha_gin  (actual time=3.269..3.270 rows=2 loops=1)
        Index Cond: (ficha @> '{"pais": "Argentina"}'::jsonb)
Execution Time: 3.356 ms
```

**Sem o índice** (varredura completa forçada para comparação):

```
Seq Scan on produtos  (actual time=0.093..14.001 rows=2 loops=1)
  Rows Removed by Filter: 50148
Execution Time: 14.063 ms
```

| Cenário | Tempo | Documentos lidos |
|---|---:|---:|
| Com índice GIN | **3,4 ms** | 2 |
| Varredura completa | 14,1 ms | 50.150 |

O índice ocupa **2 MB** para 50 mil documentos (`jsonb_path_ops` guarda só *hashes* dos caminhos e valores). O ganho cresce com o volume, porque a varredura aumenta de forma linear e a busca pelo índice não.

## 3. Saídas reais das consultas

**Busca:** `select slug, ficha->'uvas', ficha->>'pais' from produtos_por_ficha('loja-modelo', '{"uvas":["Malbec"]}', 'vinhos')`

```
         slug          |    uvas    |   pais
-----------------------+------------+-----------
 alamos-malbec-750ml   | ["Malbec"] | Argentina
 trapiche-malbec-750ml | ["Malbec"] | Argentina
```

**Agregação:** `select chave, valor, total, filtro from facetas_ficha('loja-modelo', 'vinhos') where chave in ('pais', 'tipo')`

```
 chave |     valor      | total |           filtro
-------+----------------+-------+----------------------------
 pais  | Chile          |     8 | {"pais": "Chile"}
 pais  | Brasil         |     6 | {"pais": "Brasil"}
 pais  | Argentina      |     2 | {"pais": "Argentina"}
 pais  | Portugal       |     2 | {"pais": "Portugal"}
 tipo  | tinto          |    13 | {"tipo": "tinto"}
 tipo  | espumante      |     3 | {"tipo": "espumante"}
 tipo  | branco         |     1 | {"tipo": "branco"}
 tipo  | espumante rosé |     1 | {"tipo": "espumante rosé"}
```

**Evento gravado pelo gatilho:** `select tipo, documento->>'total', jsonb_array_length(documento->'itens') from eventos`

```
     tipo      | total | itens
---------------+-------+-------
 pedido.criado | 89.80 |     1
 pedido.criado | 44.90 |     1
```

## 4. Capturas de tela

**Filtros da categoria gerados a partir dos documentos** (Tipo, País, Região, Linha, Uvas, Doçura):

![Filtros da categoria Vinhos](img/facetas-vinhos.webp)

**Filtro por valor dentro de lista** (`{"uvas":["Malbec"]}`):

![Filtro Malbec](img/filtro-malbec.webp)

**Filtro booleano** (`{"sem_acucar":true}` em Energéticos):

![Filtro sem açúcar](img/filtro-sem-acucar.webp)

**Ficha técnica de um vinho** (campos do documento: tipo, uvas, país, região, doçura, harmonização):

![Ficha do vinho](img/ficha-vinho.webp)

**Ficha técnica de uma cerveja** (outros campos: estilo, origem, amargor, artesanal):

![Ficha da cerveja](img/ficha-cerveja.webp)

## 5. Como reproduzir

```bash
# banco local de testes (Postgres 16)
PGHOST=/tmp PGPORT=5499 PGUSER=postgres npm run test:db

# testes de interface (sobe o site em modo demonstração)
npm run test:e2e

# testes de contrato contra a API publicada
npm run test:api
```
