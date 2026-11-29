# Especificação do Projeto

## Cenário atual ("como é hoje")

O cliente chama a loja no WhatsApp, pergunta o que tem e o preço, manda o endereço e paga na entrega ou por Pix conferido no celular do atendente. O balcão vende do mesmo estoque, sem baixa automática. Quando falta produto, o gerente compra no atacado da esquina e manda foto da nota para a matriz, quando lembra. A matriz consolida tudo em planilha no fim do mês.

## Cenário desejado ("como deveria ser")

Cada filial tem sua loja online. O cliente escolhe os produtos, paga por Pix com QR Code e o pedido chega ao painel da filial e ao WhatsApp da loja já pago, com os itens e o status "em preparação". O estoque da filial baixa na hora, seja a venda online, no caixa ou no totem. Quando o estoque fica baixo, a filial é alertada e pede reposição à matriz com um clique. Toda compra local exige a nota fiscal anexada, e a matriz vê tudo ao vivo: vendas, compras, perdas, promoções e o ranking das filiais.

## Personas

| Persona | Perfil no sistema | Objetivo | Dor atual |
|---|---|---|---|
| **Ricardo Almeida**, 45, dono da rede | Admin da matriz | Saber quanto cada filial vende e o que cada uma compra | Só descobre problemas no fechamento do mês |
| **Fernanda Souza**, 31, gerente da Filial Savassi | Admin da filial / gerente | Não deixar faltar o que mais vende de madrugada | Reposição pedida por mensagem se perde |
| **Diego Martins**, 24, atendente | Vendedor (caixa/PDV) | Vender rápido no balcão sem errar o troco | Vende item que acabou no site minutos antes |
| **Camila Rocha**, 27, cliente | Cliente da loja online | Pedir cerveja gelada às 2h e saber que vai chegar | Pedido por WhatsApp sem confirmação de pagamento |

## Histórias de usuário

| ID | Como… | Quero… | Para… |
|---|---|---|---|
| HU-01 | cliente | escolher a filial mais próxima e ver o que ela tem em estoque | não comprar algo que acabou |
| HU-02 | cliente | pagar por Pix com QR Code, cartão ou NuPay | finalizar sem conversar com ninguém |
| HU-03 | cliente | que o pedido pago abra uma conversa no WhatsApp da loja | acompanhar a entrega com a própria loja |
| HU-04 | cliente | escolher bebida gelada ou natural | receber do jeito que vou consumir |
| HU-05 | gerente da filial | ver os pedidos chegando em tempo real e mudar o status | organizar a separação |
| HU-06 | gerente da filial | ser alertada quando um produto ficar abaixo do mínimo | pedir reposição a tempo |
| HU-07 | gerente da filial | pedir reposição à matriz e confirmar o recebimento | ter rastreio do que chegou |
| HU-08 | gerente da filial | registrar uma compra local anexando a nota | abastecer a loja sem esperar a matriz |
| HU-09 | atendente | vender no caixa (PDV) ou deixar o cliente usar o totem | atender rápido no balcão |
| HU-10 | dono da rede | ver faturamento, pedidos e estoque de todas as filiais | decidir com dados |
| HU-11 | dono da rede | cadastrar um produto e incluí-lo em todas as filiais de uma vez | padronizar o catálogo |
| HU-12 | dono da rede | criar uma promoção com quantidade limitada e prazo | não vender abaixo do preço depois do lote |
| HU-13 | dono da rede | ver as notas fiscais das compras locais | ter transparência total |
| HU-14 | dono da rede | ver o ranking dos produtos e das filiais e exportar em CSV | acompanhar o desempenho |
| HU-15 | dono da rede | convidar pessoas para a equipe por e-mail com papéis distintos | controlar quem faz o quê |

## Requisitos funcionais

Prioridade: **ALTA**, **MÉDIA** ou **BAIXA**. Status: ✅ implementado · 🧪 coberto por teste automatizado · 🔜 planejado.

### Loja online (cliente)

| ID | Requisito | Prioridade | Status |
|---|---|---|---|
| RF-01 | Exibir a vitrine de cada filial com o estoque daquela filial (`/f/<filial>`) | ALTA | ✅ |
| RF-02 | Manter um carrinho separado por filial | ALTA | ✅ 🧪 |
| RF-03 | Buscar produtos por nome e voltar à vitrine ao limpar a busca | MÉDIA | ✅ 🧪 |
| RF-04 | Confirmar maioridade (18+) antes de exibir a loja | ALTA | ✅ 🧪 |
| RF-05 | Finalizar pedido com entrega ou retirada, gelada ou natural | ALTA | ✅ |
| RF-06 | Pagar por Pix (BR Code e QR Code), cartão de crédito ou NuPay (simulados na demonstração) | ALTA | ✅ 🧪 |
| RF-07 | Abrir o WhatsApp da filial com os itens e o status "em preparação" após o pagamento | ALTA | ✅ 🧪 |
| RF-08 | Exibir promoções vigentes com preço promocional e unidades restantes | MÉDIA | ✅ |

### Filial

| ID | Requisito | Prioridade | Status |
|---|---|---|---|
| RF-09 | Listar e atualizar os pedidos da filial em tempo real | ALTA | ✅ |
| RF-10 | Controlar o estoque da filial com histórico de movimentações (entrada, perda, ajuste, venda) | ALTA | ✅ 🧪 |
| RF-11 | Alertar mudanças e estoque baixo, com marcação de "visto" por usuário | MÉDIA | ✅ |
| RF-12 | Solicitar reposição à matriz e confirmar o recebimento | ALTA | ✅ 🧪 |
| RF-13 | Registrar compra local exigindo nota fiscal (foto, PDF ou cupom) | ALTA | ✅ 🧪 |
| RF-14 | Operar caixa (PDV) e totem de autoatendimento | ALTA | ✅ |
| RF-15 | Gerenciar a equipe da filial (gerente, vendedor, estoquista) | MÉDIA | ✅ |
| RF-16 | Consultar relatórios de vendas da filial (dia, produtos, pagamento, canal, horário) com exportação CSV | MÉDIA | ✅ |

### Matriz

| ID | Requisito | Prioridade | Status |
|---|---|---|---|
| RF-17 | Visão geral da rede: faturamento, pedidos, reposições pendentes, compras e perdas | ALTA | ✅ 🧪 |
| RF-18 | Cadastrar e configurar filiais (WhatsApp, chave Pix, taxa de entrega, pedido mínimo) | ALTA | ✅ |
| RF-19 | Gerenciar o catálogo único e "incluir em todas as filiais" | ALTA | ✅ |
| RF-20 | Aprovar e enviar reposições (total ou parcial) | ALTA | ✅ 🧪 |
| RF-21 | Ver a atividade das filiais, incluindo compras locais e notas fiscais | ALTA | ✅ |
| RF-22 | Criar promoções por lote de unidades e prazo, por filial ou para a rede | MÉDIA | ✅ 🧪 |
| RF-23 | Relatórios da rede com ranking de filiais e de produtos | MÉDIA | ✅ 🧪 |
| RF-24 | Convidar membros da equipe por e-mail | MÉDIA | ✅ |
| RF-25 | Recriar os dados de exemplo (modo apresentação) | BAIXA | ✅ |
| RF-26 | Relatórios avançados: margem, curva ABC, giro de estoque, previsão de reposição | BAIXA | 🔜 |
| RF-27 | Emissão de NFC-e na venda | MÉDIA | 🔜 |

## Requisitos não funcionais

| ID | Requisito | Prioridade | Como é atendido |
|---|---|---|---|
| RNF-01 | O estoque nunca pode ficar negativo, mesmo com vendas simultâneas | ALTA | Baixa atômica (`update … where quantidade >= qtd`) dentro da transação do pedido · teste de concorrência |
| RNF-02 | O preço cobrado deve vir sempre do servidor | ALTA | O navegador envia só produto e quantidade; `criar_pedido` lê preço e promoção do banco · teste |
| RNF-03 | Isolamento de dados entre filiais e entre empresas | ALTA | Row Level Security em todas as tabelas de negócio · testes de RLS |
| RNF-04 | Operações críticas devem ser atômicas | ALTA | Funções SQL transacionais (venda, reposição, compra, promoção) |
| RNF-05 | Interface responsiva (celular, tablet do caixa, desktop) e instalável | ALTA | Tailwind CSS + PWA |
| RNF-06 | Atualização em tempo real de pedidos e estoque | MÉDIA | Supabase Realtime |
| RNF-07 | Implantação em nuvem gerenciada ou na infraestrutura da empresa | MÉDIA | Vercel + Supabase, ou Docker (`docker compose up`) |
| RNF-08 | Rastreabilidade de toda movimentação de estoque | ALTA | Tabela `movimentacoes_estoque` com saldo após, usuário, pedido e compra |
| RNF-09 | Pix não pago deve expirar e devolver o estoque | MÉDIA | `expirar_pagamentos()` agendada com pg_cron · teste |
| RNF-10 | Mudanças no banco versionadas e reproduzíveis | ALTA | Migrações SQL numeradas + seed gerado por script |
| RNF-11 | Qualidade verificada automaticamente a cada mudança | MÉDIA | GitHub Actions: lint, tipos, build, testes de banco e de front |

## Restrições

| ID | Restrição |
|---|---|
| RE-01 | Venda de bebida alcoólica somente para maiores de 18 anos (Lei 13.106/2015) |
| RE-02 | O pagamento é simulado na demonstração: todo pedido que chega à etapa final de pagamento é aprovado (o Pix confirma sozinho em alguns segundos). A integração real com gateway fica para a fase de produção |
| RE-03 | A entrega é de responsabilidade de cada loja; o sistema não gerencia entregadores |
| RE-04 | Infraestrutura em planos gratuitos (Vercel Hobby, Supabase Free) durante a fase de demonstração |
| RE-05 | O login por perfil sem senha existe apenas no modo apresentação |

## Diagrama de casos de uso

```mermaid
flowchart LR
  cliente([Cliente])
  filial([Equipe da filial])
  matriz([Admin da matriz])
  servidor([Servidor / rotinas agendadas])

  subgraph Sistema SuaAdega24hrs
    uc1(Navegar na loja da filial)
    uc2(Montar carrinho por filial)
    uc3(Pagar com Pix, cartão ou NuPay)
    uc4(Enviar pedido ao WhatsApp)
    uc5(Atender pedidos)
    uc6(Vender no caixa / totem)
    uc7(Movimentar estoque)
    uc8(Pedir reposição)
    uc9(Registrar compra local com nota)
    uc10(Ver relatórios)
    uc11(Cadastrar filiais e catálogo)
    uc12(Aprovar e enviar reposição)
    uc13(Criar promoção por lote)
    uc14(Auditar compras e notas)
    uc15(Expirar Pix não pago)
    uc16(Encerrar promoções vencidas)
  end

  cliente --> uc1 & uc2 & uc3
  uc3 -.include.-> uc4
  filial --> uc5 & uc6 & uc7 & uc8 & uc9 & uc10
  matriz --> uc10 & uc11 & uc12 & uc13 & uc14
  servidor --> uc15 & uc16
```
