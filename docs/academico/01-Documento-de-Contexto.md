# Documento de Contexto

## Introdução

As adegas e distribuidoras de bebidas que funcionam 24 horas cresceram nas cidades brasileiras como ponto de conveniência de madrugada: cerveja gelada, gelo, carvão, destilados e itens de última hora. Muitas operam em **rede**: um centro de distribuição (matriz) abastece várias lojas de bairro (filiais), e cada loja vende no balcão, por WhatsApp e, cada vez mais, por canais digitais.

O **SuaAdega24hrs** é uma plataforma web e mobile que reúne a operação dessa rede em um único sistema: loja online de cada filial, caixa (PDV) e totem, estoque por loja, reposição entre filial e matriz, compras locais com nota fiscal, promoções e relatórios, com a matriz enxergando tudo em tempo real.

## Problema

Na operação típica de uma rede de adegas:

- **Estoque desencontrado.** Site, WhatsApp e balcão vendem do mesmo estoque físico sem controle único. Vende-se o que já acabou e o cliente descobre só na entrega.
- **Matriz às cegas.** As filiais compram de fornecedores locais para não faltar produto, mas a matriz não sabe o que entrou, de quem e por quanto. Notas fiscais se perdem.
- **Reposição por mensagem.** Pedidos de reposição à matriz viajam por WhatsApp e planilha, sem rastreio do que foi pedido, enviado e recebido.
- **Promoções sem controle.** Uma oferta anunciada continua valendo depois que o lote acaba, e a loja vende abaixo do preço sem perceber.
- **Venda online improvisada.** O cliente monta o pedido por conversa, o pagamento é conferido manualmente e o pedido se perde entre mensagens.

## Objetivos

### Objetivo geral

Desenvolver uma plataforma que integre vendas e gestão de uma rede de adegas 24 horas, com estoque único por loja, transparência total para a matriz e venda online com pagamento e acompanhamento do pedido.

### Objetivos específicos

1. Oferecer **uma loja online por filial**, com carrinho separado por filial e pagamento por Pix (QR Code), cartão ou NuPay, enviando o pedido ao WhatsApp da loja.
2. Garantir que o **estoque nunca fique negativo**, mesmo com vendas simultâneas por canais diferentes.
3. Permitir à filial **pedir reposição** à matriz e acompanhar envio e recebimento.
4. Exigir **nota fiscal** (foto, PDF ou cupom) em toda compra local que cadastre produto novo e dar à matriz visão completa dessas compras.
5. Permitir **promoções por lote de unidades e prazo**, encerradas automaticamente ao esgotar ou vencer.
6. Oferecer **painéis por perfil** (cliente, filial e matriz) com alertas de estoque e relatórios de vendas.
7. Ser **implantável** tanto em nuvem gerenciada (Vercel + Supabase) quanto na infraestrutura da empresa (Docker).

## Justificativa

- O comércio de bebidas por aplicativo e delivery cresceu de forma consistente após 2020, e lojas de conveniência que não vendem online perdem o cliente de madrugada para os marketplaces.
- Marketplaces cobram comissões altas por pedido. Uma loja online própria por filial devolve a margem e o relacionamento com o cliente para a empresa.
- Redes pequenas não têm orçamento para ERPs de varejo, que são caros e genéricos. Uma solução específica para adega 24h (gelada × natural, venda de madrugada, confirmação de maioridade, gelo e carvão) resolve melhor e custa menos.
- A exigência de nota fiscal nas compras locais reduz perda, desvio e informalidade, e dá à matriz base para negociar com fornecedores.

## Público-alvo

| Público | Necessidade principal |
|---|---|
| **Dono / diretoria da rede (matriz)** | Ver vendas, estoque, compras e promoções de todas as filiais; cadastrar filiais e catálogo |
| **Gerente e equipe da filial** | Atender pedidos, controlar o estoque da loja, pedir reposição, registrar compras locais, operar o caixa |
| **Cliente final (maior de 18 anos)** | Comprar bebida gelada a qualquer hora, pagar online e receber ou retirar rápido |
| **Banca / empresa avaliadora** | Visualizar todas as funcionalidades de forma simples (modo apresentação com login por perfil) |
