# 03 — Padrões de codificação do app mobile

## 1. Organização e responsabilidades

| Pasta | Pode | Não pode |
|---|---|---|
| `src/app/` (telas) | Montar a interface, ler parâmetros da rota, chamar funções de `lib` e `contexto` | Montar consultas SQL/REST, conter regra de negócio reutilizável |
| `src/componentes/` | Peças visuais reutilizáveis (`Botao`, `Campo`, `Chip`, `ProdutoCard`, `Cabecalho`) | Buscar dados |
| `src/contexto/` | Estado compartilhado entre telas (filial, carrinho, sessão) | Conhecer detalhes de tela |
| `src/lib/` | Acesso a dados (`dados.ts`, `api.ts`), regras puras (`carrinho.ts`, `validar.ts`, `formatar.ts`) | Importar React Native ou componentes |

Essa divisão aplica **responsabilidade única (SRP)** e **inversão de dependência**: as telas dependem de funções (`produtosDaLoja`, `salvarProduto`, `api.criarPedido`), não de como os dados são buscados. Trocar o Supabase por outra API muda só `lib/`.

## 2. Convenções

- **Idioma do domínio em português** (mesmo padrão do site e do banco): `produtosDaLoja`, `movimentarEstoque`, `ProvedorCarrinho`. O vocabulário do código é o mesmo da conversa com o dono da adega.
- **TypeScript estrito** (`strict: true`) e tipos do domínio em [`lib/tipos.ts`](../../mobile/src/lib/tipos.ts), espelhando as tabelas e os *enums* do banco (`StatusPedido`, `StatusPagamento`, `Papel`).
- **Componentes funcionais com hooks**; nada de classes.
- **Estilos com `StyleSheet.create`** e *tokens* de tema ([`tema.ts`](../../mobile/src/tema.ts)): cores, raios, espaçamentos e tipografia num lugar só.
- **Rotas tipadas** (`experiments.typedRoutes`): `router.push({ pathname: "/produto/[id]", params: { id } })` falha na compilação se a rota não existir.
- **Lint** com `eslint-config-expo` (inclui regras de hooks do React e acessibilidade) e **checagem de tipos** no CI. O build do APK só roda se os dois passarem.

## 3. Padrões de projeto usados

| Padrão | Onde | Para quê |
|---|---|---|
| **Provider / Context** | `ProvedorLoja`, `ProvedorCarrinho`, `ProvedorSessao` | Estado global sem passar *props* por várias camadas |
| **Repository** | `lib/dados.ts` | Uma função por operação de dados; as telas não conhecem a API REST |
| **Backend for Frontend (BFF)** | `lib/api.ts` ↔ `src/app/api/app/*` no site | Operações que precisam da chave de servidor ficam no servidor |
| **Adapter** | `lib/armazenamento-seguro.ts` | Adapta o SecureStore (limite de ~2 KB) à interface de armazenamento que o supabase-js espera |
| **Funções puras** | `lib/carrinho.ts`, `lib/validar.ts`, `lib/formatar.ts` | Regras testáveis sem emulador; a tela só chama |
| **Estado derivado** | `carregando` em `ProvedorLoja`, produto lido pelo scanner em `estoque.tsx` | Evita efeitos que só copiam estado (regra `react-hooks/set-state-in-effect`) |
| **DRY** | `Botao`, `Campo`, `Chip`, `Selo`, `Vazio`, `Carregando`; `useLojaEquipe` | O mesmo botão com retorno tátil e *ripple* em todas as telas; a regra "admin de filial vê a própria filial, matriz escolhe" num hook só |

## 4. CRUD no app

| Operação | Entidade | Onde | Como |
|---|---|---|---|
| **Create** | Produto | [`equipe/produto.tsx`](../../mobile/src/app/equipe/produto.tsx) → `salvarProduto()` | `insert` na tabela `produtos` (RLS: só a matriz) |
| **Create** | Pedido | [`checkout.tsx`](../../mobile/src/app/checkout.tsx) → `api.criarPedido()` | BFF → função `criar_pedido` (transação: estoque + preço + promoção) |
| **Create** | Movimentação de estoque | [`equipe/estoque.tsx`](../../mobile/src/app/equipe/estoque.tsx) → `movimentarEstoque()` | Função `movimentar_estoque` (entrada, saída, perda, ajuste) |
| **Read** | Catálogo, filiais, estoque, pedidos | `produtosDaLoja`, `listarFiliais`, `estoqueDaLoja`, `pedidosDaLoja` | `select` na API REST com filtros |
| **Update** | Produto | `salvarProduto()` com `id` | `update` em `produtos` |
| **Update** | Status do pedido | [`equipe/pedidos.tsx`](../../mobile/src/app/equipe/pedidos.tsx) → `mudarStatus()` | `update` condicional (`status = atual` e pagamento não pendente), seguro contra dois atendentes clicando ao mesmo tempo |
| **Delete** (lógico) | Produto | Chave "Fora de linha" no formulário | `ativo = false`: some das lojas, mas o histórico de vendas continua íntegro |
| **Delete** (lógico) | Pedido | Botão "Cancelar" | Função `cancelar_pedido`: devolve o estoque e registra o motivo |

Exemplo — atualização de status com proteção contra corrida ([`lib/dados.ts`](../../mobile/src/lib/dados.ts)):

```ts
export async function mudarStatus(id: string, de: StatusPedido, para: StatusPedido) {
  const { data, error } = await supabase
    .from("pedidos")
    .update({ status: para })
    .eq("id", id)
    .eq("status", de)                       // só muda se ninguém mudou antes
    .neq("status_pagamento", "aguardando")  // não prepara pedido que não foi pago
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("O pedido mudou ou ainda aguarda o pagamento. Atualize a lista.");
}
```

## 5. Autenticação no app

```mermaid
sequenceDiagram
  actor F as Funcionário
  participant App
  participant Cofre as Keychain / Keystore
  participant Auth as Supabase Auth
  participant BFF as /api/app/sessao-demo
  participant API as API REST + RLS
  alt e-mail e senha
    F->>App: e-mail + senha
    App->>Auth: signInWithPassword
    Auth-->>App: JWT de acesso + refresh token
  else perfil de demonstração
    F->>App: toca em "Admin — Filial Savassi"
    App->>BFF: perfil
    BFF->>Auth: gera e valida link mágico (chave de servidor)
    BFF-->>App: JWT de acesso + refresh token
    App->>Auth: setSession
  end
  App->>Cofre: guarda a sessão (criptografada pelo sistema)
  App->>API: select membros (Authorization: Bearer JWT)
  API-->>App: papel e filial do usuário
  App->>API: pedidos, estoque, produtos (sempre com o JWT)
  Note over API: RLS filtra por filial e papel
```

Código: [`contexto/sessao.tsx`](../../mobile/src/contexto/sessao.tsx), [`lib/supabase.ts`](../../mobile/src/lib/supabase.ts), [`lib/armazenamento-seguro.ts`](../../mobile/src/lib/armazenamento-seguro.ts).

- O token é renovado automaticamente **só com o app em primeiro plano** (`AppState`), como recomenda o Supabase para apps móveis.
- "Sair" apaga a sessão do cofre.
- O app não guarda senha. Quem tem senha usa o preenchimento automático do sistema (`textContentType="password"` / `autoComplete="password"`).

## 6. Desempenho

- Listas longas (estoque, catálogo) com `FlatList`: só desenha o que está na tela.
- Fotos com `expo-image`: cache em disco e memória.
- Catálogo carregado uma vez por filial e reaproveitado nas abas Loja, Buscar e Categoria (filtro local, sem nova chamada).
- O acompanhamento do pedido consulta a cada 4 s só enquanto a tela está aberta. A lista de pedidos da equipe atualiza a cada 15 s.
- O bundle de JavaScript é compilado para *bytecode* Hermes no APK (~4,6 MB), e não interpretado ao abrir.
