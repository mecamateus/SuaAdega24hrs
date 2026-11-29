# ADR-0003 — PWA e duas variantes do mesmo código

**Status:** aceita · **Data:** 2026-11

## Contexto
O cliente precisa de um "app" no celular. A equipe precisa do painel no computador e do caixa no tablet. Manter apps nativos (iOS e Android) e um site separado triplicaria o trabalho.

## Decisão
Um único código Next.js instalável como **PWA**, publicado em **dois projetos do Vercel**: `web` (tudo) e `app` (só a loja). A variável `NEXT_PUBLIC_VARIANTE` decide o que cada um expõe, e o `proxy.ts` bloqueia rotas administrativas no `app`.

## Consequências
- ✅ Uma correção vale para site, app, PDV e totem ao mesmo tempo.
- ✅ Sem loja de aplicativos: instala pelo navegador e atualiza sozinho.
- ⚠️ Recursos nativos (notificação push no iOS, NFC) são limitados. Um app nativo para administradores está no roadmap.
