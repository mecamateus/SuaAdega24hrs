# 01 — Seleção e avaliação do modelo NoSQL

## 1. Ponto de partida: nem tudo no domínio tem a mesma forma

O SuaAdega24hrs tem dois tipos de dado muito diferentes:

| Dado | Como é usado | Forma |
|---|---|---|
| Estoque, pedido, pagamento, promoção, reposição | Escrito por vários canais ao mesmo tempo (site, caixa, totem). Uma venda baixa o estoque, aplica a promoção e cria o pedido **na mesma transação**. Erro aqui é prejuízo: vender o que acabou, cobrar preço errado. | **Relacional**: entidades estáveis, chaves estrangeiras, regras de integridade |
| Ficha técnica do produto | Cada categoria tem atributos próprios: cerveja (estilo, amargor, origem), vinho (uvas, país, região, doçura), destilado (tipo, base, envelhecimento), energético (sabor, sem açúcar), gelo (formato, peso), snack (tipo, sabor, peso). Lido na vitrine e usado para filtrar. Categoria nova chega sem aviso. | **Documento**: estrutura variável, aninhada, com listas |
| Histórico de eventos dos pedidos | Cada mudança de status gera um registro com o "retrato" do pedido naquele momento (itens, total, canal). Escrito uma vez, nunca alterado, lido em lote (auditoria, relatórios). | **Documento / log**: só inserção, autocontido |

A decisão central do projeto (ver [ADR 0001](../mercado/adr/0001-monolito-modular-com-regras-no-banco.md)) foi manter o núcleo **relacional**, porque ele depende de transação ACID entre várias tabelas. A pergunta desta seção é: **qual modelo NoSQL serve para as outras duas partes, e onde ele deve viver?**

## 2. Por que a ficha não cabe bem em tabela

Três alternativas relacionais foram consideradas e descartadas:

1. **Uma coluna por atributo** em `produtos` (estilo, amargor, uvas, safra, sabor, peso_g...): mais de 30 colunas, quase todas vazias em cada linha (um snack não tem uvas, uma cerveja não tem peso). Cada categoria nova exige migração de esquema.
2. **Uma tabela por categoria** (`fichas_cerveja`, `fichas_vinho`...): oito tabelas e oito telas para um dado que é só exibido e filtrado. Buscar "tudo que harmoniza com churrasco" vira um `UNION` de oito consultas.
3. **EAV (entidade-atributo-valor)**: tabela `(produto, atributo, valor)`. Flexível, mas tudo vira texto, listas viram várias linhas e cada filtro com dois atributos exige um *self-join* por atributo.

O dado é naturalmente um **documento**: um objeto com os campos que fazem sentido para aquele produto, incluindo listas (`uvas`, `harmoniza`, `drinks`).

## 3. Avaliação dos quatro modelos NoSQL

| Modelo | Exemplo | Bom para | Encaixe com a ficha e o log |
|---|---|---|---|
| **Chave-valor** | Redis, DynamoDB (simples) | Cache, sessão, contador; acesso só pela chave | ❌ Não consulta *dentro* do valor. Filtrar "vinhos do Chile" exigiria ler tudo. |
| **Colunar (wide-column)** | Cassandra, HBase | Séries temporais e escrita massiva distribuída, consultas definidas no desenho da tabela | ❌ Exagero para o volume (milhares de produtos, não bilhões). Filtros por atributo arbitrário não são o forte. |
| **Grafo** | Neo4j | Relações em várias camadas (recomendação "quem comprou X comprou Y", rotas) | ⚠️ Útil no futuro para recomendação, mas não descreve a ficha nem o log. |
| **Documento** | MongoDB, Firestore, Couchbase, **PostgreSQL JSONB** | Entidades com estrutura variável e aninhada, lidas inteiras, filtradas por campos internos | ✅ Encaixe direto: um documento por produto; um documento por evento; consultas por conteúdo e agregações. |

**Escolha: modelo de documentos.**

## 4. Onde guardar os documentos: matriz de decisão

Com o modelo escolhido, a segunda decisão é o motor. Foram avaliados três candidatos com critérios objetivos e pesos definidos pelo contexto do projeto (rede de adegas, equipe pequena, custo baixo, dados no Brasil).

Notas de 1 (ruim) a 5 (ótimo):

| Critério | Peso | PostgreSQL JSONB (Supabase) | MongoDB Atlas | Cloud Firestore |
|---|---:|---:|---:|---:|
| Consultas por conteúdo e índice em campos internos | 3 | 5 (operadores `@>`, `?`, `jsonpath`, índice GIN) | 5 (consultas e índices multikey) | 3 (filtros limitados, índice composto manual) |
| Agregação (facetas, contagens) | 2 | 5 (SQL + `jsonb_each`, `jsonb_array_elements`) | 5 (*aggregation pipeline*) | 2 (agregação limitada, cobrada por leitura) |
| Transação junto com o núcleo relacional (pedido + evento) | 3 | 5 (mesma transação ACID) | 2 (transação distribuída entre dois bancos, exige *outbox*/consistência eventual) | 2 (idem) |
| Segurança: mesma regra de acesso por loja (RLS) | 3 | 5 (as mesmas políticas de RLS já usadas no sistema) | 3 (regras próprias no app ou App Services) | 3 (*security rules* separadas) |
| Operação e custo para a equipe | 2 | 5 (já em produção, sem serviço extra) | 3 (cluster gratuito M0 limitado, mais um serviço) | 3 (cobrança por leitura) |
| Escala horizontal de escrita | 1 | 3 (vertical + réplicas de leitura; suficiente para o volume) | 5 (*sharding* nativo) | 5 (gerenciado) |
| Dados no Brasil (LGPD, latência) | 2 | 5 (região São Paulo) | 4 (região São Paulo disponível) | 4 (região São Paulo disponível) |
| **Total ponderado** (máx. 80) | | **78** | **59** | **47** |

**Escolha: documentos JSONB no PostgreSQL já usado pelo sistema.**

### Por que não um segundo banco (MongoDB)?

O MongoDB seria uma escolha correta para a ficha isolada. O problema aparece no **log de eventos**: o evento "pedido criado" precisa existir **se e somente se** o pedido existir. Com dois bancos, a gravação do pedido (Postgres) e do evento (Mongo) não cabe numa transação só. Seria preciso um padrão *outbox* com fila e reprocessamento, ou aceitar eventos perdidos ou duplicados. Com JSONB, pedido e evento são gravados na **mesma transação**: ou os dois existem, ou nenhum.

Também pesou a segurança: o sistema já isola cada filial pelo RLS do Postgres. Os eventos herdam a mesma política (`pode_na_loja`) sem duplicar regra em outro lugar.

## 5. Trade-offs assumidos

| Risco | Impacto | Mitigação |
|---|---|---|
| Documento sem esquema aceita qualquer coisa (erro de digitação vira campo novo) | Ficha inconsistente entre produtos | Restrição `check (jsonb_typeof(ficha) = 'object')`; **esquema na leitura** por categoria (`categorias.esquema_ficha`) define rótulos e ordem; campos fora do esquema aparecem no fim, sem quebrar a tela |
| Escala horizontal de escrita menor que a de um banco distribuído | Limite em volumes de bilhões de documentos | Volume real: milhares de produtos e dezenas de milhares de eventos por mês por rede. Teste com 50.150 documentos: 3,4 ms com o índice GIN ([04](04-evidencias-e-testes.md)). Se o log crescer muito: particionar `eventos` por mês |
| Atualização de campo interno reescreve o documento inteiro | Custo de escrita em documentos grandes | Fichas pequenas (< 1 KB). Eventos nunca são atualizados (só inserção) |
| Índice GIN ocupa espaço e deixa a escrita um pouco mais lenta | Mais disco | `jsonb_path_ops`: índice menor (2 MB para 50 mil documentos), suficiente para o operador `@>` usado nas buscas |

## 6. Resultado

- O **modelo de dados NoSQL selecionado é o de documentos**, aplicado exatamente onde o domínio tem estrutura variável (ficha) ou é um registro imutável e autocontido (eventos).
- O **motor escolhido é o PostgreSQL com JSONB**: obteve a maior nota na matriz de decisão por unir consultas de documento, transação única com o núcleo e a mesma camada de segurança.
- O restante do sistema continua relacional, onde consistência forte é obrigatória.
