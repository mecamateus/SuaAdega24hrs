# 02 — Projeto de interface e fluxo de telas do app mobile

## 1. Público e objetivos

| Perfil | Usa o app para | Contexto de uso |
|---|---|---|
| **Cliente** (persona Lucas, 27 anos) | Ver o que tem gelado agora na filial mais perto, pedir e pagar com Pix sem esperar atendente | Celular, à noite ou de madrugada, muitas vezes com pressa; uma mão só |
| **Admin / gerente da filial** (persona Rafael) | Ver os pedidos chegando, avançar o status, conferir e corrigir o estoque com o leitor de código de barras | Atrás do balcão, em pé, entre um atendimento e outro |
| **Admin da matriz** (persona Fernanda) | Acompanhar as filiais e manter o catálogo da rede (preço, cadastro, produto fora de linha) | Fora do escritório, quando precisa mudar um preço na hora |

Princípios de interface derivados desses contextos:

1. **Polegar primeiro**: ações principais no rodapé (barra "Adicionar", "Continuar", "Fazer pedido") e abas embaixo, ao alcance de uma mão.
2. **Alvos de toque de pelo menos 44 pt (iOS) / 48 dp (Android)**: botões com `minHeight` 48–50 e `hitSlop` nos ícones pequenos.
3. **Tema escuro** com contraste alto (texto `#fafaf9` sobre `#0a0908`): uso noturno, menos brilho na cara do cliente no balcão.
4. **Um objetivo por tela**, com retorno imediato: vibração curta ao adicionar, *selo* de status com cor, carregamentos com indicador nativo.

## 2. Mapa de telas

```mermaid
flowchart TB
  subgraph Abas["Abas nativas"]
    L["🏠 Loja"]
    B["🔎 Buscar"]
    C["🛒 Carrinho"]
    P["🧾 Pedidos"]
    E["🪪 Equipe"]
  end
  L --> F["Escolher filial<br/>(sheet)"]
  L --> CAT["Categoria"]
  L --> PR["Produto"]
  B --> PR
  CAT --> PR
  PR -->|Adicionar| C
  C --> CK["Checkout"]
  CK --> PED["Pedido: Pix, andamento, WhatsApp"]
  P --> PED
  E -->|login| PAINEL["Painel da equipe"]
  PAINEL --> EP["Pedidos da filial"]
  PAINEL --> ES["Estoque"]
  PAINEL --> SC["Leitor de código<br/>(câmera, tela cheia)"]
  SC -->|código lido| ES
  PAINEL --> PRODS["Catálogo (matriz)"]
  PRODS --> FORM["Cadastrar / editar produto"]
```

| Tela | Arquivo | Tipo de navegação |
|---|---|---|
| Loja (início) | `src/app/(abas)/index.tsx` | Aba |
| Buscar | `src/app/(abas)/buscar.tsx` | Aba |
| Carrinho | `src/app/(abas)/carrinho.tsx` | Aba com *badge* da quantidade |
| Meus pedidos | `src/app/(abas)/pedidos.tsx` | Aba |
| Equipe (login / painel) | `src/app/(abas)/equipe.tsx` | Aba |
| Escolher filial | `src/app/filial.tsx` | *Form sheet* (iOS) / tela (Android) |
| Categoria | `src/app/categoria/[slug].tsx` | Pilha |
| Produto | `src/app/produto/[id].tsx` | Modal (iOS) / pilha (Android) |
| Checkout | `src/app/checkout.tsx` | Pilha |
| Pedido (Pix e andamento) | `src/app/pedido/[id].tsx` | Pilha |
| Pedidos da filial | `src/app/equipe/pedidos.tsx` | Pilha |
| Estoque | `src/app/equipe/estoque.tsx` | Pilha + folha de movimentação |
| Leitor de código | `src/app/equipe/scanner.tsx` | Modal em tela cheia |
| Catálogo | `src/app/equipe/produtos.tsx` | Pilha |
| Produto (formulário) | `src/app/equipe/produto.tsx` | Modal (iOS) / pilha (Android) |

## 3. Fluxos principais

### Cliente: do produto ao Pix pago

```mermaid
sequenceDiagram
  actor U as Cliente
  participant A as App
  participant S as Servidor
  U->>A: abre o app pela 1ª vez
  A-->>U: "Você tem 18 anos ou mais?"
  U->>A: Sim, tenho
  U->>A: Cervejas → Heineken → Gelada → Adicionar (vibra)
  U->>A: Carrinho → Continuar
  A-->>U: avisa se faltar valor para o pedido mínimo da filial
  U->>A: nome, WhatsApp, retirada/entrega, Pix → Fazer pedido
  A->>S: POST /api/app/pedidos
  S-->>A: pedido #, total, Pix copia e cola
  A-->>U: QR Code + "Copiar Pix" + "Já paguei"
  S-->>A: (consulta a cada 4 s) pagamento aprovado
  A-->>U: andamento + "Enviar pedido no WhatsApp da loja"
```

### Equipe: ler o código e corrigir o estoque

1. Equipe → **Estoque** → botão do código de barras.
2. Na primeira vez, o app explica por que precisa da câmera e pede permissão. Se a pessoa negou antes, oferece **Abrir ajustes**.
3. A câmera lê o EAN, o celular vibra e a tela volta ao estoque com o produto **já aberto** na folha de movimentação.
4. Escolhe **Entrada / Saída / Perda / Ajuste**, digita a quantidade e a observação (ex.: "garrafa quebrada") e salva. O saldo atualiza na hora para o site, o caixa e o totem.

## 4. Padrões de interação de iOS e Android

O mesmo código usa o componente nativo de cada sistema onde o comportamento esperado é diferente:

| Elemento | iOS | Android | Onde |
|---|---|---|---|
| **Barra de abas** | `UITabBar` nativa com **SF Symbols** (`house.fill`, `cart.fill`...) e *badge* vermelho padrão | **Navigation bar do Material 3** com **Material Symbols**, indicador em pílula no item ativo | `(abas)/_layout.tsx` (`expo-router/native-tabs`) |
| **Escolher filial** | **Form sheet** com alça (*grabber*) e alturas 50% / 90% | Tela com cabeçalho Material | `_layout.tsx` (`presentation: "formSheet"`) |
| **Detalhe do produto / formulário** | Apresentação **modal** (desliza de baixo, arrasta para fechar) | Pilha com animação Material (`fade_from_bottom`) | `_layout.tsx` |
| **Voltar** | Gesto de deslizar pela borda esquerda; botão voltar mínimo | Botão/gesto **Voltar do sistema**, com **voltar preditivo** (Android 14+) ativado | `app.json` (`predictiveBackGestureEnabled`) |
| **Confirmar ação destrutiva** | **Action sheet** nativo (`ActionSheetIOS`) | **Diálogo** Material (`Alert`) | `equipe/pedidos.tsx` |
| **Toque** | Esmaecimento (opacidade) | **Ripple** do Material | `componentes/ui.tsx` (`android_ripple`) |
| **Liga/desliga** | `UISwitch` | Switch do Material | `equipe/produto.tsx` |
| **Sombra / elevação** | `shadow*` | `elevation` | `tema.ts` |
| **Puxar para atualizar** | `UIRefreshControl` | Indicador circular do Material com cor da marca | listas |
| **Teclado** | `KeyboardAvoidingView` com `padding` | Ajuste automático da janela | checkout, login, formulários |
| **Preenchimento automático** | `textContentType` (nome, telefone, e-mail, senha do Keychain) | `autoComplete` (Google Autofill) | `checkout.tsx`, `equipe.tsx` |
| **Retorno tátil** | Taptic Engine (`selection`, `success`, `error`) | Vibração curta equivalente | todas as ações |
| **Áreas seguras** | Notch, Dynamic Island, indicador Home | Barra de status e navegação por gestos (*edge-to-edge*) | `react-native-safe-area-context` |
| **Ícone** | Ícone com cantos do sistema | **Ícone adaptativo** (frente + fundo) e **monocromático** (ícones temáticos do Android 13+) | `app.json` |
| **Compartilhar** | Folha de compartilhamento do iOS | *Share sheet* do Android | `pedido/[id].tsx` (`Share.share`) |
| **Permissão de câmera** | Texto de `NSCameraUsageDescription` | Diálogo de permissão em tempo de execução | `scanner.tsx`, `app.json` |

## 5. Acessibilidade

- Todos os botões têm `accessibilityRole="button"`. Os botões só com ícone (+, −, código de barras, novo produto) têm `accessibilityLabel` ("Adicionar Heineken Long Neck 330ml", "Ler código de barras").
- Estados anunciados pelo leitor de tela: `disabled`/`busy` nos botões, `selected` nos chips de filtro, `checked` na escolha de filial.
- Campos com rótulo visível **e** `accessibilityLabel`; erro de validação aparece em texto, não só em cor.
- Títulos das telas marcados como `header` para navegação por títulos no VoiceOver/TalkBack.
- Contraste do texto principal acima de 15:1; texto secundário (`#a8a29e` sobre `#0a0908`) acima de 7:1.
- Fontes do sistema respeitam o tamanho de letra escolhido no celular.
- O carrinho também avisa com texto quanto falta para o pedido mínimo, não só desabilitando o botão.

## 6. Telas no emulador Android

Capturas feitas automaticamente pelos testes de sistema (Maestro) no emulador Android 14 do GitHub Actions. Ver [04 — Testes](04-testes.md).

| | | |
|---|---|---|
| ![Verificação de idade](img/emulador/01-verificacao-idade.png) | ![Início](img/emulador/02-inicio.png) | ![Categoria](img/emulador/04-categoria-cervejas.png) |
| Verificação de idade | Loja (início) | Categoria |
| ![Produto](img/emulador/05-produto.png) | ![Filial](img/emulador/06-escolher-filial.png) | ![Busca](img/emulador/07-busca.png) |
| Produto com ficha técnica | Escolher filial | Busca |
| ![Carrinho](img/emulador/08-carrinho.png) | ![Equipe](img/emulador/09-equipe-login.png) | |
| Carrinho | Acesso da equipe | |
