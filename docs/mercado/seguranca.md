# Segurança

## Modelo de ameaças (resumo)

| Ameaça | Mitigação | Verificado por |
|---|---|---|
| Cliente altera o preço no navegador | Preço calculado no banco; o payload não tem campo de preço | CT-02, CT-25 |
| Duas vendas do último item | Baixa atômica condicionada ao saldo | CT-05 |
| Filial lê dados de outra filial | RLS por `loja_id` com `pode_na_loja()` | CT-10, CT-46 |
| Visitante lê pedidos (dados pessoais) | RLS; leitura do pedido pelo cliente só via servidor, pelo ID não adivinhável | CT-12, CT-23 |
| Marcar pedido como pago sem pagar | `registrar_pagamento` só para `service_role` | CT-08, CT-28 (DEF-01 corrigido) |
| Disparar rotinas internas pela API | Revogação explícita por papel | CT-09 |
| Vazamento de nota fiscal | Bucket privado por pasta `tenant/loja`, URL assinada | — |
| Venda a menor de idade | Confirmação 18+ e documento na entrega | CT-40 |

## Checklist antes de produção real

- [ ] Desligar `DEMO_APRESENTACAO` (login por perfil) e usar login por e-mail ou senha com MFA para administradores
- [ ] **Rotacionar a chave secreta do Supabase**, porque a atual já apareceu em logs da demonstração
- [ ] Gateway de pagamento real com webhook assinado (HMAC) em `/api/pagamentos/webhook`
- [ ] Revisar todas as políticas RLS com dados reais e rodar `npm run test:db`
- [ ] Rate limit no `criar_pedido` (evitar reserva abusiva de estoque com Pix não pago)
- [ ] Monitoramento de erros (Sentry) e alertas de disponibilidade
- [ ] Backups diários com teste de restauração (plano pago do Supabase ou `pg_dump` agendado)
- [ ] Política de privacidade e termos de uso (LGPD): base legal, retenção e exclusão de dados do cliente
- [ ] Emissão de NFC-e integrada
