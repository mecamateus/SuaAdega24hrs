# 01 — Arquitetura e tecnologias do app mobile

## Visão geral

O app **SuaAdega24hrs** (pasta [`mobile/`](../../mobile)) é o segundo front-end da aplicação distribuída. Ele usa o **mesmo back-end** do site: banco PostgreSQL com regras e RLS no Supabase, e as rotas do servidor Next.js. Não há regra de negócio duplicada no celular. Preço, estoque, promoção e permissão continuam sendo decididos no servidor.

```mermaid
flowchart LR
  subgraph Celular["📱 App (Expo / React Native)"]
    UI["Telas (Expo Router)"]
    CTX["Contextos: filial, carrinho, sessão"]
    SEC["Cofre seguro<br/>Keychain (iOS) / Keystore (Android)"]
    CAM["Câmera: leitor de código de barras"]
  end
  subgraph Supabase["☁️ Supabase (São Paulo)"]
    AUTH["Auth (JWT)"]
    REST["API REST (PostgREST)"]
    DB[("PostgreSQL<br/>RLS + funções")]
  end
  subgraph Site["▲ Servidor Next.js (Vercel)"]
    BFF["/api/app/* (BFF do app)"]
  end
  UI --> CTX
  CTX -- "catálogo, estoque, pedidos da equipe,<br/>CRUD de produtos (JWT no cabeçalho)" --> REST
  CTX -- "login / renovação de token" --> AUTH
  AUTH -. "sessão" .-> SEC
  CTX -- "pedido com Pix, situação do pedido,<br/>pagamento de demonstração, login por perfil" --> BFF
  BFF -- "chave de servidor" --> REST
  REST --> DB
  CAM --> UI
```

### Dois caminhos até o servidor

| Caminho | Quando é usado | Por quê |
|---|---|---|
| **App → API REST do Supabase** | Catálogo, filiais, estoque, pedidos da filial, mudança de status, cancelamento, movimentação de estoque, cadastro e edição de produto | O RLS do banco já protege cada operação. O token JWT do usuário vai em toda chamada, e o banco decide o que cada papel pode ver e alterar. Não faz sentido um servidor intermediário só repassando. |
| **App → `/api/app/*` (BFF) → Supabase** | Criar pedido com Pix, consultar a situação do pedido (cliente sem login), aprovar pagamento de demonstração, abrir sessão por perfil | Essas operações precisam da **chave de servidor**, que nunca pode ir para dentro do app. O BFF (*backend for frontend*) expõe só o mínimo necessário. |

As 4 rotas do BFF estão em [`src/app/api/app`](../../src/app/api/app):

| Rota | Faz | Proteções |
|---|---|---|
| `POST /api/app/pedidos` | Valida, chama `criar_pedido` (canal `app`) e gera o Pix copia e cola | Validação de nome/WhatsApp/endereço; limite de 20 pedidos por IP a cada 10 min; preço e estoque calculados pelo banco |
| `GET /api/app/pedidos/:id` | Situação do pedido para o cliente acompanhar | Id não adivinhável (UUID); não devolve nome, telefone nem endereço do cliente |
| `POST /api/app/pedidos/:id/pagar` | Aprova o pagamento **na demonstração** | Só funciona com gateway simulado; com gateway real, quem confirma é o webhook |
| `POST /api/app/sessao-demo` | Login de um toque por perfil (apresentação) | Só no modo apresentação; devolve tokens JWT da sessão |

## Tecnologias e por que foram escolhidas

| Tecnologia | Versão | Uso | Justificativa |
|---|---|---|---|
| **React Native** | 0.88 | Interface nativa | Componentes viram componentes nativos de verdade (UIKit no iOS, Views do Android). A equipe já domina React e TypeScript do site. |
| **Expo** | SDK 58 | Plataforma do app | Recomendado pela própria documentação do React Native. Dá acesso a câmera, cofre seguro e vibração com módulos mantidos, e gera os projetos nativos sob demanda (*Continuous Native Generation*). |
| **Expo Router** | 58 | Navegação por arquivos (`src/app/`) | Mesmo modelo de rotas do Next.js usado no site: cada arquivo é uma tela, e os `_layout.tsx` definem pilhas e abas. Abas **nativas** de cada sistema. |
| **TypeScript** | 6 | Tipagem | Tipos compartilham o formato dos dados do banco; erros aparecem antes de rodar. |
| **supabase-js** | 2 | API REST + Auth | Cliente oficial; renova o token sozinho e guarda a sessão no armazenamento que o app indicar. |
| **expo-secure-store** | 58 | Sessão do usuário | Keychain (iOS) e Keystore (Android): o token não fica em texto aberto no aparelho. |
| **expo-camera** | 58 | Leitor de código de barras | Leitura de EAN-13, EAN-8, UPC-A e Code 128 direto no aparelho. |
| **expo-haptics** | 58 | Retorno tátil | Vibração curta ao adicionar ao carrinho, confirmar e errar, no padrão de cada sistema. |
| **expo-clipboard** | 58 | Copiar o Pix | "Copia e cola" do Pix. |
| **expo-image** | 58 | Fotos do catálogo | Cache em disco e transição suave. |
| **react-native-qrcode-svg** | 6 | QR Code do Pix | Gera o QR no próprio aparelho a partir do código copia e cola. |
| **AsyncStorage** | 2 | Carrinho, filial escolhida, pedidos do aparelho | Dados não sensíveis que precisam sobreviver ao fechar o app. |
| **Maestro** | — | Testes de sistema | Roda fluxos de usuário num emulador Android no CI. |

## Estrutura de pastas

```
mobile/
├── app.json                 # nome, ícones, permissões e plugins nativos (câmera, splash, cofre)
├── src/
│   ├── app/                 # TELAS (Expo Router): cada arquivo é uma rota
│   │   ├── _layout.tsx      #   pilha raiz + provedores + verificação de idade
│   │   ├── (abas)/          #   abas nativas: Loja, Buscar, Carrinho, Pedidos, Equipe
│   │   ├── categoria/[slug].tsx, produto/[id].tsx, filial.tsx
│   │   ├── checkout.tsx, pedido/[id].tsx
│   │   └── equipe/          #   pedidos, estoque, scanner, produtos, produto (formulário)
│   ├── componentes/         # peças de interface reutilizáveis (botão, campo, card de produto...)
│   ├── contexto/            # estado global: filial, carrinho, sessão
│   ├── lib/                 # regras puras, acesso a dados e API (sem interface)
│   └── tema.ts              # cores, espaçamentos, tipografia e elevação por plataforma
├── tests/                   # testes unitários (node:test)
├── .maestro/                # testes de sistema (Maestro)
└── apk/                     # APK gerado pelo CI
```

A separação segue três camadas:

1. **Telas** (`src/app`) só montam a interface e reagem ao usuário.
2. **Estado** (`src/contexto`) guarda o que várias telas compartilham.
3. **Dados e regras** (`src/lib`) não importam nada de interface. As regras puras (carrinho, validação, formatação, fluxo de status) são testadas sem emulador.

## Segurança

| Camada | Medida |
|---|---|
| Chave do Supabase | O app só tem a chave **publicável** (a mesma do site). Ela não dá acesso a nada além do que o RLS libera ao papel anônimo. A chave de servidor fica só no Vercel. |
| Sessão | JWT + *refresh token* guardados no **Keychain/Keystore** ([`armazenamento-seguro.ts`](../../mobile/src/lib/armazenamento-seguro.ts)), divididos em pedaços porque o cofre aceita ~2 KB por chave. O token só é renovado com o app em primeiro plano. |
| Autorização | Feita no banco (RLS): admin da Savassi não vê pedidos da Pampulha nem pelo app; só a matriz escreve no catálogo; movimentar estoque exige papel de gestão naquela filial. |
| Preço | O app manda só `produto_id`, `quantidade` e `gelada`. O preço vem do catálogo no banco, nunca do aparelho. |
| Pagamento | O app não confirma pagamento: quem confirma é o servidor (webhook do gateway; na demonstração, a rota de aprovação simulada). |
| Câmera | Permissão pedida só ao abrir o leitor, com texto explicando o uso; a imagem não é gravada nem enviada. |
| Dados do cliente | A tela de acompanhamento não recebe nome, telefone nem endereço. |
