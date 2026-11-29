# Roadmap

## Entregue (demonstração)
- [x] Next.js 16 + Supabase + PWA, deploy no Vercel (site e app do cliente) e Docker
- [x] Matriz e filiais: estoque, loja online e carrinho por filial
- [x] Pagamento por Pix (BR Code e QR Code), cartão e NuPay (simulados) e pedido no WhatsApp da filial
- [x] Painel da filial: pedidos ao vivo, estoque com histórico, caixa (PDV) e totem, equipe
- [x] Reposição filial → matriz com envio parcial e confirmação de recebimento
- [x] Compras locais com nota fiscal obrigatória e transparência para a matriz
- [x] Promoções por lote de unidades e prazo, com encerramento automático
- [x] Catálogo único com "incluir em todas as filiais" e convite de equipe por e-mail
- [x] Alertas de estoque com "visto" por usuário
- [x] Relatórios e dashboard (vendas por dia, top produtos, pagamento, canal, horário, ranking de filiais, CSV)
- [x] 150 produtos com foto própria
- [x] Testes automatizados (banco, API/OpenAPI, Playwright) e CI no GitHub Actions
- [x] Documentação acadêmica, ADRs, runbook e checklist de segurança

## Antes de um cliente real
- [ ] Login com senha ou link por e-mail (desligar o modo apresentação) e rotação das chaves
- [ ] Gateway de pagamento real (Mercado Pago, Pagar.me ou Asaas) com webhook assinado
- [ ] Emissão de NFC-e
- [ ] Política de privacidade e termos (LGPD)
- [ ] Monitoramento de erros, backups e domínio próprio
- [ ] Horário de funcionamento e área de entrega por filial

## Depois
- [ ] App para administradores
- [ ] Relatórios avançados: margem, curva ABC, giro e previsão de reposição
- [ ] Web Push: "seu pedido saiu para entrega"
- [ ] Cupons e combos (kit churrasco = carvão + gelo + cerveja)
- [ ] Integração com iFood, 99Food e Uber Direct
- [ ] Multiempresa por subdomínio com cadastro self-service
