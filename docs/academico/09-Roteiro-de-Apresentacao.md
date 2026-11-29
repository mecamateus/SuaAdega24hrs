# Roteiro de Apresentação

Guia para apresentar o SuaAdega24hrs a uma banca ou a uma empresa em cerca de 10 minutos, mais as perguntas prováveis com respostas apoiadas no próprio repositório.

## Antes de começar (30 minutos antes)

| Item | Como |
|---|---|
| Acordar o banco | O plano gratuito do Supabase pausa por inatividade. Abra https://suaadega24hrs-web.vercel.app e navegue um pouco |
| Dados limpos | Entre como **Admin da matriz** e clique em **Recriar dados de exemplo** |
| Abas abertas | `/apresentacao`, `/f/savassi`, `/login` e o quadro do GitHub Projects |
| App no celular | Escaneie o QR Code de https://suaadega24hrs-app.vercel.app para mostrar a versão mobile |
| Plano B | Vídeo curto gravado do fluxo completo, caso a internet falhe |

## Roteiro (cerca de 10 minutos)

### 1. Problema e solução (1 min) · `/apresentacao`

- Uma rede de adegas 24h vende por WhatsApp, balcão e site, sem estoque único, e a matriz não enxerga as compras das filiais.
- O SuaAdega24hrs junta loja online por filial, caixa, estoque, reposição e compras com nota fiscal num só sistema.
- Mostre a faixa de números (telas, funções SQL, políticas RLS, testes).

### 2. Cliente (2 min) · **Loja Online**

1. Confirme a maioridade e escolha a **Filial Savassi**.
2. Adicione produtos, incluindo um em promoção, e mostre que o carrinho é da filial.
3. Finalize com **Pix**: aparece o QR Code e o "copia e cola".
4. Em alguns segundos o pagamento é aprovado e o botão do **WhatsApp** abre a conversa com os itens e "em preparação".

### 3. Filial (2 min) · **Escolher um perfil → Filial Savassi**

1. O pedido aparece em **Pedidos** ao vivo. Avance o status.
2. Em **Estoque**, mostre a baixa e o histórico de movimentações.
3. Peça **reposição à matriz** de um produto com estoque baixo.
4. Em **Compras locais**, mostre que a nota fiscal é obrigatória.
5. Volte à apresentação e abra **Abrir o caixa (PDV)** para uma venda de balcão.

### 4. Matriz (2 min) · **Admin da matriz**

1. **Visão geral** da rede: faturamento, filiais e alertas.
2. **Reposição**: aprove o pedido da Savassi (envio total ou parcial).
3. **Atividade das filiais**: a nota fiscal da compra local.
4. **Relatórios**: top 10 produtos, formas de pagamento, horário de pico, ranking de filiais e exportação CSV.

### 5. Engenharia (2 min) · `/apresentacao`

1. **Know-how**: clique em *Concorrência sem venda fantasma* e mostre o `update … where quantidade >= v_qtd` real.
2. **Testes**: 33 de 33 passando. Abra um teste do banco, um da API e um do front.
3. Conte o **DEF-01**: os testes de API acharam uma função de pagamento chamável por qualquer visitante, o defeito foi reproduzido localmente e corrigido na migração 000009.
4. Mostre o **Swagger** e o quadro do **GitHub Projects** (etapas entregues e melhorias abertas).

### 6. Encerramento (1 min)

- O que está pronto, o que é simulado (pagamento) e o próximo passo para um cliente real: [`03-roadmap`](../03-roadmap.md) e [checklist de segurança](../mercado/seguranca.md).

## Perguntas prováveis

| Pergunta | Resposta | Onde mostrar |
|---|---|---|
| Por que não microsserviços, como na especificação original? | Para o volume de uma rede de adegas, uma transação no Postgres resolve o que microsserviços resolveriam com sagas e mensageria, com menos custo e menos pontos de falha | [ADR-0001](../mercado/adr/0001-monolito-modular-com-regras-no-banco.md) |
| Como garante que não vende o último item duas vezes? | A baixa é atômica e condicionada ao saldo; a segunda transação encontra zero e é recusada | Card de concorrência; teste CT-05 |
| E se o cliente alterar o preço no navegador? | O navegador não envia preço; o banco calcula preço, promoção e taxa | Card "Preço nunca vem do navegador"; CT-02 e CT-25 |
| Uma filial vê os dados de outra? | Não. A Row Level Security filtra cada consulta no próprio banco | Card "Multiempresa"; CT-10 e CT-46 |
| O pagamento é real? | Não, é simulado (restrição RE-02). Existe a rota de webhook para um gateway real | [Especificação](02-Especificacao-do-Projeto.md#restrições) |
| Login sem senha não é inseguro? | É, por isso só existe no modo apresentação e está no checklist para desligar | [ADR-0005](../mercado/adr/0005-modo-apresentacao.md) |
| Como o sistema escala? | Servidor sem estado (escala horizontal); o limite é o Postgres, com o caminho de um banco por cliente grande | [Arquitetura](04-Arquitetura-da-Solucao.md) |
| Como foi o uso de IA no desenvolvimento? | Como ferramenta de apoio, com cada entrega validada, testada e versionada pelo autor | [Metodologia](07-Metodologia-e-Gestao.md) |
| Como vocês testam? | Três camadas automatizadas no CI: banco (Postgres real), API (contrato OpenAPI) e front (Playwright) | [Plano de testes](06-Plano-e-Registro-de-Testes.md) |
| Qual foi o problema mais difícil? | As permissões padrão do Supabase (DEF-01): o ambiente de teste não reproduzia a produção até ser ajustado para imitá-la | [ADR-0006](../mercado/adr/0006-permissoes-explicitas-por-papel.md) |

## Trechos para saber explicar sem consulta

1. `criar_pedido` em [`supabase/migrations/…000006_promocoes.sql`](../../supabase/migrations/20261128000006_promocoes.sql): validações, baixa atômica, divisão do item entre preço promocional e cheio.
2. `pode_na_loja` e as políticas de `pedidos` em [`…000003_matriz_filiais.sql`](../../supabase/migrations/20261128000003_matriz_filiais.sql).
3. O teste de concorrência em [`tests/db/regras.test.mjs`](../../tests/db/regras.test.mjs): duas conexões, a primeira segura a linha, a segunda é recusada.
4. A migração de permissões [`…000009_permissoes_api.sql`](../../supabase/migrations/20261128000009_permissoes_api.sql).
