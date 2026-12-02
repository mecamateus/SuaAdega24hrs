# 04 — Plano e registro de testes do app mobile

## Estratégia

| Nível | Ferramenta | O que cobre | Quando roda |
|---|---|---|---|
| **Estático** | TypeScript (`tsc --noEmit`) + ESLint (`eslint-config-expo`) | Tipos, rotas tipadas, regras de hooks do React, acessibilidade de imagens | A cada *push* (CI) |
| **Unidade** | `node:test` ([`mobile/tests`](../../mobile/tests)) | Regras puras: carrinho, resumo do pedido, validação do checkout, máscara de telefone, fluxo de status | A cada *push* (CI) |
| **Integração** | Testes de banco e de API do projeto ([`tests/db`](../../tests/db), [`tests/api`](../../tests/api)) | As funções e o RLS que o app usa: `criar_pedido`, isolamento entre filiais, `movimentar_estoque`, preço vindo do catálogo | A cada *push* (CI do site) |
| **Sistema** | **Maestro** num **emulador Android 14** ([`mobile/.maestro`](../../mobile/.maestro)) | O app instalado (APK de release), usado como um usuário: toques, digitação, rolagem, navegação, com capturas de tela | A cada *push* em `mobile/` (CI), depois do build do APK |

O pipeline está em [`.github/workflows/android-apk.yml`](../../.github/workflows/android-apk.yml): **verificar → gerar APK → testes de sistema no emulador**. O APK só é gerado se lint, tipos e testes unitários passarem. As capturas e o relatório JUnit dos testes de sistema voltam para o repositório em `docs/mobile/img/emulador` e `docs/mobile/relatorio-maestro.xml`.

## Testes de unidade (12)

| Suíte | Caso | Resultado |
|---|---|---|
| Carrinho | Somar o mesmo produto acumula a quantidade | ✅ |
| Carrinho | Gelada e natural são itens separados | ✅ |
| Carrinho | Quantidade zero remove o item | ✅ |
| Carrinho | Quantidade tem teto de 999 | ✅ |
| Carrinho | Subtotal arredonda em centavos (sem erro de ponto flutuante: 3 × 0,10 = 0,30) | ✅ |
| Carrinho | Resumo soma a taxa só na entrega e calcula quanto falta para o mínimo | ✅ |
| Checkout | Retirada só exige nome e WhatsApp | ✅ |
| Checkout | WhatsApp sem DDD é recusado | ✅ |
| Checkout | Entrega exige rua, número e bairro | ✅ |
| Formatação | Máscara do telefone enquanto digita (fixo e celular) | ✅ |
| Formatação | Volume em ml ou litros | ✅ |
| Fluxo do pedido | Retirada: pronto → entregue; entrega: pronto → saiu para entrega | ✅ |

```
# tests 12
# suites 4
# pass 12
# fail 0
```

## Testes de sistema (Maestro, emulador Android)

| # | Fluxo | Passos | Evidência |
|---|---|---|---|
| 01 | Verificação de idade, vitrine, categoria e produto | Instala limpo → recusa até confirmar 18+ → vitrine → rola até "Mais pedidos" → Cervejas → Heineken → ficha técnica | Capturas 01 a 05 |
| 02 | Trocar de filial | Toca em "Comprando em…" → folha de filiais → Pampulha → confere a filial no topo | Captura 06 |
| 03 | Buscar produto | Aba Buscar → digita "gelo" → resultado "Gelo em cubos" | Captura 07 |
| 04 | Adicionar ao carrinho | Produto → +5 → Adicionar → aba Carrinho → subtotal | Captura 08 |
| 05 | Acesso da equipe | Aba Equipe → perfis de demonstração e login por e-mail | Captura 09 |
| 06 | Checkout com Pix até o pagamento aprovado | Carrinho → Continuar → nome e WhatsApp → Fazer pedido → QR Code do Pix → aprovação → andamento | Capturas 10 a 12 |
| 07 | Painel da equipe | Login como admin da Savassi → pedidos da filial → estoque → filtro "abaixo do mínimo" | Capturas 13 a 16 |

Os fluxos 06 e 07 usam as rotas novas do servidor (`/api/app/*`). Por isso só rodam depois que o código do servidor está publicado (branch `main`). Nas outras branches ficam de fora com `--exclude-tags servidor`.

Resultado da última execução: [`relatorio-maestro.xml`](relatorio-maestro.xml) (formato JUnit) e capturas em [`img/emulador`](img/emulador).

## Testes manuais de usabilidade

Roteiro para aplicar com 3 a 5 pessoas (clientes e funcionários), cronometrando e anotando onde travaram:

| Tarefa | Perfil | Critério de sucesso |
|---|---|---|
| Pedir 6 cervejas geladas para retirar, pagando com Pix | Cliente | Concluir em menos de 90 s sem ajuda |
| Trocar para a filial mais perto antes de pedir | Cliente | Encontrar a troca de filial sem ajuda |
| Achar um produto pela busca digitando só parte do nome | Cliente | Encontrar na primeira tentativa |
| Confirmar e marcar como pronto o pedido que acabou de chegar | Funcionário | Menos de 20 s, sem errar o pedido |
| Registrar a perda de 1 garrafa lendo o código de barras | Funcionário | Concluir sem digitar o nome do produto |
| Mudar o preço de um produto e tirar outro de linha | Matriz | Concluir as duas tarefas sem ajuda |

## Defeitos encontrados durante o desenvolvimento

| Defeito | Como foi achado | Correção |
|---|---|---|
| Efeitos que copiavam estado causavam renderizações em cascata | Lint (`react-hooks/set-state-in-effect`) | Estado derivado (`carregando` do catálogo, produto lido pelo leitor) e primeira carga agendada |
| Imagens sem texto alternativo | Lint (`jsx-a11y/alt-text`) | `alt` com o nome do produto nas fotos informativas e vazio nas decorativas |
| Sessão do Supabase maior que o limite de ~2 KB do cofre seguro | Revisão do armazenamento | Adaptador que divide o valor em pedaços (`armazenamento-seguro.ts`) |
| O lint do app usava a configuração do site (Next.js) | Execução do lint no CI | Configuração própria (`mobile/eslint.config.js`) e pasta `mobile/` ignorada pelo site |
