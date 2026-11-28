# Roadmap

## Fase 0: base ✅ (este commit)
- [x] Next.js 16 + Supabase + PWA, deploy no Vercel
- [x] Schema multi-tenant com RLS, baixa atômica de estoque e histórico
- [x] Loja on-line: vitrine, produto, carrinho, checkout (entrega/retirada, gelada/natural, troco)
- [x] Confirmação de 18+
- [x] Painel: visão geral, pedidos ao vivo, estoque com entradas e perdas
- [x] PDV e totem
- [x] App do entregador
- [x] Modo demonstração

## Fase 1: primeiro cliente real
- [ ] Escolher a adega piloto: nome, logo, cores, endereço, horário, taxa e raio
- [ ] Fotos reais dos produtos (sessão na loja) → Supabase Storage
- [ ] Cadastro e edição de produtos e categorias no painel, com upload de foto
- [ ] Cadastro de equipe e entregadores no painel (convite por e-mail)
- [ ] Acompanhamento do pedido pelo cliente (link com token, sem login)
- [ ] Aviso sonoro e notificação de novo pedido no painel
- [ ] Domínio próprio no Vercel
- [ ] Política de privacidade e termos (LGPD)

## Fase 2: pagamento e retenção
- [ ] PIX on-line (Mercado Pago ou Asaas) com webhook de confirmação
- [ ] Web Push: "seu pedido saiu para entrega"
- [ ] Cupons e combos (ex.: kit churrasco = carvão + gelo + cerveja)
- [ ] Cálculo de taxa por bairro/distância
- [ ] Relatórios: produtos mais vendidos, giro, ruptura, exportação CSV

## Fase 3: marketplaces e SaaS
- [ ] Integração iFood (Merchant API) → `canal = 'ifood'`
- [ ] 99Food e Uber Direct
- [ ] Multi-adega por subdomínio + onboarding self-service
- [ ] Emissão de NFC-e
