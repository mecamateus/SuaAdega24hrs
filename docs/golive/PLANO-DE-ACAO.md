# Plano de ação — Go-live do SuaAdega24hrs como SaaS

> Branch de integração: **`Implementacao_golive`**. A `main` continua sendo a **demonstração** (modo apresentação, pagamento simulado) até o go-live.

## Objetivo

Transformar a demonstração num **SaaS de verdade**, operando numa **loja real**:

- várias empresas (redes de adegas) no mesmo sistema;
- todas as camadas de segurança;
- pagamento e nota fiscal reais;
- operação de loja completa;
- **desenvolvimento 100% local**, com o banco rodando na máquina.

## Decisões já tomadas

| Tema | Decisão | Consequência |
|---|---|---|
| Banco no desenvolvimento | **Local**, com o Supabase CLI (`supabase start`, em Docker) | Cada dev tem Postgres, Auth, Storage e Realtime na própria máquina; nada de testar em produção |
| Banco em produção | **Supabase gerenciado** (plano Pro, região São Paulo) | Backups diários e sem pausa por inatividade |
| Multiempresa | **Um banco compartilhado com RLS** (`tenant_id` + `loja_id`), como hoje | Mais barato e simples de operar; isolamento garantido por políticas e testes |
| Hospedagem | Vercel **Pro** (o plano gratuito proíbe uso comercial) | Custo fixo mensal; ver [custos](#custos-estimados) |
| Demonstração | Continua existindo, isolada, com a flag `DEMO_APRESENTACAO` | Nunca ligada em produção (teste automático garante) |

## Fluxo de trabalho no Git

```
main                    ← demonstração (estável, apresentada para bancas)
└── Implementacao_golive        ← integração do go-live (protegida, só via PR)
    ├── golive/f0-ambiente-local
    ├── golive/f1-autenticacao
    ├── golive/f1-auditoria
    └── …                       ← uma branch por item; PR para Implementacao_golive
```

- Cada item do plano vira uma branch `golive/<fase>-<assunto>`, com PR para `Implementacao_golive` e CI verde.
- Uma vez por semana, a `main` é trazida para a `Implementacao_golive` (merge) para não divergir.
- O **go-live** é um PR final de `Implementacao_golive` para a `main`, com o checklist go/no-go cumprido.
- Commits no nome do autor, sem coautoria de ferramentas.

## Ambientes

| Ambiente | Banco | App | Para quê |
|---|---|---|---|
| **Local** | Supabase CLI em Docker (`127.0.0.1:54321`, Studio em `:54323`) | `npm run dev` | Desenvolvimento e testes; dados fictícios |
| **CI** | Supabase CLI no GitHub Actions | build + testes | Toda PR roda migrações do zero + testes |
| **Homologação** | Projeto Supabase separado | Vercel (preview da `Implementacao_golive`) | Validação com o cliente piloto, dados de teste |
| **Produção** | Supabase Pro (São Paulo) | Vercel Pro, domínio próprio | Loja real |

Regras:
- Migrações **só** via arquivo em `supabase/migrations`, aplicadas por pipeline. Nunca à mão no painel.
- Produção nunca recebe `seed.sql` nem `demo.sql`.

---

## Fases

Estimativas em **dias de trabalho** (sessões), aproximadas. Fases 1 a 3 têm ordem obrigatória; 4 a 6 podem correr em paralelo depois da 3.

### Fase 0 — Ambiente local e base de engenharia (2–3 dias)

| # | Item | Pronto quando |
|---|---|---|
| 0.1 | `supabase init` + `config.toml` versionado; migrações atuais rodando no `supabase start` | `npx supabase start && npx supabase db reset` sobe tudo do zero |
| 0.2 | Seeds separados: `seed.dev.sql` (fictício) × nada em produção | `db reset` local cria empresa e filiais de teste |
| 0.3 | `.env.local` apontando para o Supabase local; `README` de setup em 5 passos | Dev novo roda o projeto em menos de 15 min |
| 0.4 | Testes de banco rodando contra o Supabase local (não mais só o bootstrap) | `npm run test:db` usa o stack real |
| 0.5 | CI com Supabase CLI (migrações do zero + testes) em toda PR | PR não passa com migração quebrada |
| 0.6 | Proteção de branch na `Implementacao_golive` (PR obrigatório, CI verde) | Push direto bloqueado |
| 0.7 | Tipos do banco gerados (`supabase gen types`) e usados no código | Erro de coluna vira erro de compilação |
| 0.8 | Validação de entrada com **zod** em todas as Server Actions e rotas | Nenhuma action aceita `FormData` sem schema |

### Fase 1 — Identidade, acesso e segurança (5–7 dias)

**Autenticação**

| # | Item |
|---|---|
| 1.1 | Login real: e-mail + senha e link mágico; **remover o login por perfil** fora do modo demo (flag + teste que falha se ligada em produção) |
| 1.2 | **MFA (TOTP) obrigatório** para dono, admin da matriz e admin da filial |
| 1.3 | Recuperação de senha, troca de e-mail, expiração de sessão e "sair de todos os dispositivos" |
| 1.4 | Política de senha (tamanho mínimo, verificação de senhas vazadas) e bloqueio por tentativas |
| 1.5 | Convite de equipe com expiração e aceite explícito; revogar acesso remove a sessão |

**Autorização e dados**

| # | Item |
|---|---|
| 1.6 | **Auditoria de RLS tabela por tabela**, com teste para cada política: leitura, escrita, outro tenant, outra filial e anônimo |
| 1.7 | `alter default privileges` revogando EXECUTE de funções novas para anon/authenticated (resolve o DEF-01 na raiz); teste que lista toda função `security definer` e confere os GRANTs |
| 1.8 | Uso mínimo da service role: só em webhooks e rotinas; nunca em caminho acionado pelo cliente sem verificação |
| 1.9 | **Log de auditoria** imutável (`auditoria`: quem, o quê, quando, de onde, antes/depois) para estoque, preço, promoção, pagamento, equipe e configurações |
| 1.10 | Criptografia de campos sensíveis (CPF, certificado A1, chaves de gateway) com Supabase Vault |

**Aplicação e infraestrutura**

| # | Item |
|---|---|
| 1.11 | Cabeçalhos de segurança: CSP estrita, HSTS, X-Frame-Options, Referrer-Policy e Permissions-Policy |
| 1.12 | Rate limit no login, no `criar_pedido`, nos convites e no upload; proteção contra reserva abusiva de estoque com Pix não pago |
| 1.13 | Upload seguro: checar o tipo real do arquivo (não só a extensão), limitar tamanho, renomear e servir notas só por URL assinada curta |
| 1.14 | **Rotação de todas as chaves** (a secreta atual vazou em logs); segredos só no Vercel/Vault, nunca `NEXT_PUBLIC_` |
| 1.15 | Varredura contínua: Dependabot, `npm audit` no CI, CodeQL e secret scanning do GitHub |
| 1.16 | Checklist **OWASP ASVS nível 2** preenchido e pentest básico (OWASP ZAP) antes do go-live |

### Fase 2 — SaaS multiempresa (4–6 dias)

| # | Item |
|---|---|
| 2.1 | **Cadastro self-service** da empresa: cria o tenant, a matriz, o primeiro admin e o catálogo inicial a partir de um modelo |
| 2.2 | Resolução do tenant por **subdomínio** (`<rede>.suaadega24hrs.com.br`) e domínio próprio opcional no `proxy.ts` (hoje é por variável de ambiente) |
| 2.3 | **Planos e assinatura** (cobrança recorrente via Asaas, Pagar.me ou Stripe) com limites por plano (filiais, usuários, produtos) e bloqueio por inadimplência |
| 2.4 | **Painel da plataforma** (super admin): empresas, planos, status, suporte com acesso auditado |
| 2.5 | Testes de isolamento entre **empresas** (não só entre filiais) em todas as tabelas |
| 2.6 | Exportar e excluir dados de uma empresa ou de um cliente final (LGPD) |
| 2.7 | Identidade visual por empresa (logo, cor, nome) na loja e nos e-mails |

### Fase 3 — Pagamentos reais (4–5 dias)

| # | Item |
|---|---|
| 3.1 | Escolha do gateway (Mercado Pago, Pagar.me ou Asaas) com conta **por empresa** (cada rede recebe no próprio CNPJ) |
| 3.2 | **Pix dinâmico real** (cobrança com txid e expiração) substituindo o BR Code estático |
| 3.3 | Cartão com **tokenização do gateway**: o sistema nunca vê o número do cartão (PCI SAQ-A) |
| 3.4 | **Webhook assinado** (HMAC), idempotente (`gateway_id` único) e com reprocessamento; `registrar_pagamento` só pelo webhook |
| 3.5 | Estorno e cancelamento integrados ao gateway, devolvendo o estoque |
| 3.6 | Conciliação diária: pedidos × recebimentos do gateway, com relatório de divergências |
| 3.7 | Remover o pagamento simulado do caminho de produção (fica só no modo demo) |

### Fase 4 — Fiscal e legal (4–6 dias)

| # | Item |
|---|---|
| 4.1 | **NFC-e** via provedor (Focus NFe, PlugNotas ou eNotas): emissão no pagamento, cancelamento e contingência |
| 4.2 | Cadastro fiscal do produto: NCM, CEST, CFOP e tributação, com validação |
| 4.3 | Certificado A1 por empresa, guardado criptografado (Vault) e com alerta de vencimento |
| 4.4 | DANFE NFC-e e QR Code no comprovante do PDV e no pedido online |
| 4.5 | **LGPD**: política de privacidade, termos de uso, banner de cookies, base legal por dado, retenção e canal do titular |
| 4.6 | Venda de álcool: confirmação 18+ com data de nascimento no cadastro do cliente e checklist de documento na entrega |
| 4.7 | Contrato SaaS e acordo de tratamento de dados (DPA) com cada empresa cliente |

### Fase 5 — Operação real da loja (5–7 dias)

| # | Item |
|---|---|
| 5.1 | **Horário de funcionamento** por filial (incluindo 24h e feriados) e loja fechada no site fora do horário |
| 5.2 | **Área de entrega** por bairro, CEP ou raio, com taxa e tempo estimado por região |
| 5.3 | **WhatsApp oficial** (Cloud API) com mensagens de status automáticas, no lugar do link `wa.me` |
| 5.4 | Notificações: som e push de pedido novo no painel e push para o cliente |
| 5.5 | Impressão do pedido em impressora térmica (cozinha/balcão) |
| 5.6 | **Caixa completo**: abertura, sangria, suprimento, fechamento com conferência e relatório por operador |
| 5.7 | **PDV offline**: vende sem internet e sincroniza depois, com tratamento de conflito de estoque |
| 5.8 | Inventário (contagem e ajuste com justificativa), unidades e packs (fardo ↔ unidade) e validade/lote |
| 5.9 | Cadastro de clientes (opcional), histórico de pedidos e repetir pedido |
| 5.10 | Fotos reais da loja piloto e catálogo real importado por planilha |

### Fase 6 — Confiabilidade e operação (3–4 dias)

| # | Item |
|---|---|
| 6.1 | **Monitoramento de erros** (Sentry) no front, no servidor e nas funções |
| 6.2 | Logs estruturados com `tenant_id` e `request_id`, e alertas (erro de pagamento, webhook falhando, NFC-e rejeitada) |
| 6.3 | Uptime externo e página de status |
| 6.4 | **Backups**: diários do plano Pro + `pg_dump` semanal externo + **teste de restauração** registrado |
| 6.5 | Desempenho: índices revisados (`EXPLAIN` nas consultas do painel), cache da vitrine e paginação dos relatórios |
| 6.6 | Pipeline de migração para produção com aprovação manual e plano de rollback |
| 6.7 | Runbook de incidentes atualizado e simulação de queda (banco, gateway e provedor fiscal) |
| 6.8 | SLOs definidos: disponibilidade da loja, tempo de confirmação do pagamento e tempo de emissão da NFC-e |

### Fase 7 — Piloto e go-live (5–10 dias corridos)

| # | Item |
|---|---|
| 7.1 | Escolher a **loja piloto**: contrato, dados fiscais, gateway e certificado |
| 7.2 | Importar catálogo, estoque inicial e equipe; fazer o treinamento (manual curto e vídeo por perfil) |
| 7.3 | **Operação paralela** de 3 a 7 dias (sistema antigo + novo) com conferência diária |
| 7.4 | Checklist **go/no-go** (abaixo) assinado |
| 7.5 | Virada: PR `Implementacao_golive` → `main`, domínio próprio e acompanhamento intensivo na primeira semana |
| 7.6 | Retrospectiva e backlog da versão seguinte |

---

## Problemas conhecidos e onde cada um é resolvido

| Problema (card do GitHub Projects) | Fase |
|---|---|
| Rotacionar a chave secreta do Supabase | 1.14 |
| Desligar o login por perfil sem senha | 1.1 |
| Gateway real com webhook assinado | 3.1–3.4 |
| Limite de pedidos por cliente | 1.12 |
| Backups, monitoramento e alertas | 6.1–6.4 |
| LGPD | 4.5, 2.6 |
| NFC-e | 4.1–4.4 |
| Horário e área de entrega | 5.1–5.2 |
| Relatórios avançados | depois do go-live |
| App de administradores | depois do go-live |
| Notificação push | 5.4 |
| Cupons e combos | depois do go-live |
| Marketplaces (iFood, 99Food, Uber) | depois do go-live |
| Multiempresa por subdomínio | 2.1–2.2 |
| Fotos com rótulo em inglês / produtos sem foto | 5.10 (fotos reais do piloto) |
| Variáveis do Supabase no CI | 0.5 |
| Pausa do plano gratuito | Decisões (Supabase Pro) |
| Valor `entregador` sobrando no enum `papel_usuario` | 0.1 (recriar o tipo numa migração) |

## Checklist go/no-go

- [ ] Todos os testes verdes (banco, API, front e isolamento entre empresas) e cobertura das políticas RLS em 100% das tabelas
- [ ] Modo demonstração **desligado** em produção (teste automático) e todas as chaves rotacionadas
- [ ] MFA ativo para todos os administradores da loja piloto
- [ ] Pagamento real testado: Pix, cartão, estorno e webhook duplicado
- [ ] NFC-e emitida e cancelada em homologação **e** em produção
- [ ] Backup restaurado com sucesso em ambiente separado
- [ ] Sentry, alertas e uptime funcionando
- [ ] Política de privacidade, termos e contrato assinados
- [ ] Operação paralela concluída sem divergência de estoque nem de caixa
- [ ] Pentest básico sem vulnerabilidade alta aberta

## Custos estimados

Valores de referência (conferir na contratação):

| Item | Estimativa mensal |
|---|---|
| Vercel Pro | a partir de US$ 20 por membro |
| Supabase Pro | a partir de US$ 25 + computação |
| Domínio `.com.br` | ~R$ 40 por ano |
| Sentry | plano gratuito no início |
| Provedor de NFC-e | por empresa/nota (varia por provedor) |
| Gateway de pagamento | taxa por transação (Pix e cartão) |
| WhatsApp Cloud API | por conversa iniciada |

## Cronograma resumido

| Semana | Fases |
|---|---|
| 1 | Fase 0 completa e início da Fase 1 |
| 2 | Fase 1 (segurança) |
| 3 | Fase 2 (SaaS) e início da Fase 3 |
| 4 | Fase 3 (pagamentos) e Fase 4 (fiscal) |
| 5 | Fase 5 (operação da loja) |
| 6 | Fase 6 (confiabilidade) e preparação do piloto |
| 7 | Fase 7: piloto, operação paralela e go-live |

Total aproximado: **30 a 45 dias de trabalho**, conforme a disponibilidade da loja piloto e a homologação fiscal na SEFAZ do estado.
