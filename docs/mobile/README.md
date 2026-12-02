# App mobile — SuaAdega24hrs (Expo / React Native)

Segundo front-end da aplicação distribuída: um **app nativo para Android e iOS** feito com **React Native 0.88 + Expo SDK 58**, que usa o mesmo back-end do site (Supabase/PostgreSQL com RLS + rotas do servidor Next.js).

- **Código:** [`mobile/`](../../mobile)
- **APK para Android:** [`mobile/apk/SuaAdega24hrs.apk`](../../mobile/apk/SuaAdega24hrs.apk) (gerado pelo CI; ver [05](05-build-e-instalacao.md))
- **Pipeline:** [`.github/workflows/android-apk.yml`](../../.github/workflows/android-apk.yml) — lint, tipos e testes → APK → testes de sistema num emulador Android

| Documento | Conteúdo |
|---|---|
| [01 — Arquitetura e tecnologias](01-arquitetura-e-tecnologias.md) | Diagrama, app ↔ API REST ↔ BFF, tecnologias e justificativas, estrutura de pastas, segurança |
| [02 — Projeto de interface e fluxo de telas](02-projeto-de-interface-e-fluxos.md) | Personas e contexto de uso, mapa de telas, fluxos, **padrões de interação iOS × Android**, acessibilidade, capturas |
| [03 — Padrões de codificação](03-padroes-de-codificacao.md) | Camadas, convenções, padrões de projeto, **CRUD**, **autenticação**, desempenho |
| [04 — Testes](04-testes.md) | Unidade, integração e **testes de sistema automatizados (Maestro) no CI/CD**, roteiro de usabilidade, defeitos |
| [05 — Build, instalação e execução](05-build-e-instalacao.md) | Instalar o APK, como o CI gera, desenvolvimento, iOS, ambientes |

## O que o app faz

**Cliente** (sem login)
- Confirma maioridade (18+) na primeira abertura.
- Escolhe a filial; vê o catálogo **com o estoque e as ofertas daquela filial**.
- Navega por categoria, busca, vê o produto com a **ficha técnica** (documento JSONB, ver [`docs/nosql`](../nosql)) e escolhe gelada ou natural.
- Carrinho separado por filial, com aviso de pedido mínimo.
- Checkout com retirada ou entrega, Pix, cartão ou NuPay.
- **Pix com QR Code** gerado no aparelho e "copia e cola"; acompanhamento do pedido ao vivo; envio do pedido para o **WhatsApp da loja**.
- Histórico dos pedidos feitos no aparelho.

**Equipe** (login com JWT; sessão no Keychain/Keystore)
- Login por e-mail e senha ou por perfil de demonstração.
- **Pedidos da filial**: confirmar, preparar, marcar pronto/entregue, cancelar (com *action sheet* no iOS e diálogo Material no Android).
- **Estoque**: saldo, filtro "abaixo do mínimo", entrada, saída, perda e ajuste.
- **Leitor de código de barras** pela câmera, que abre direto o produto no estoque.
- **Catálogo da rede** (só matriz): cadastrar, editar e tirar de linha (CRUD).

## Mapa para a rubrica

| Habilidade | Evidência |
|---|---|
| **H21c** — padrões de codificação da aplicação mobile, adequados aos padrões de interação iOS e Android | [03](03-padroes-de-codificacao.md): camadas, convenções, padrões de projeto, lint e tipos no CI. [02 §4](02-projeto-de-interface-e-fluxos.md#4-padrões-de-interação-de-ios-e-android): 15 elementos com o componente nativo de cada sistema (abas nativas com SF Symbols / Material Symbols, *sheet*, *action sheet* × diálogo, *ripple*, voltar preditivo, ícone adaptativo...) |
| **H23e** — implementar o projeto de interface e o fluxo de telas da aplicação mobile | 15 telas em [`mobile/src/app`](../../mobile/src/app); fluxos completos do cliente e da equipe; APK funcional; capturas do emulador em [02 §6](02-projeto-de-interface-e-fluxos.md#6-telas-no-emulador-android) |
| **H24d** — elaborar e documentar o projeto de interface e o fluxo de telas da aplicação mobile | [02](02-projeto-de-interface-e-fluxos.md): personas e contexto de uso, princípios, mapa de telas, diagramas de fluxo, tabela de padrões por plataforma, acessibilidade |
| **H27c** — testes de sistema, com automação e CI/CD | [04](04-testes.md): 7 fluxos Maestro rodando o APK num emulador Android 14 no GitHub Actions a cada *push*, com relatório JUnit e capturas gravadas no repositório |
| H23d — autenticação | [03 §5](03-padroes-de-codificacao.md#5-autenticação-no-app): JWT do Supabase Auth, sessão no cofre do sistema, RLS por filial e papel |
