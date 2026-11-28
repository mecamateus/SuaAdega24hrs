# Documento de Contexto

## Introdução

O mercado de distribuição de bebidas no Brasil é composto majoritariamente por pequenas e médias empresas familiares que atuam simultaneamente em múltiplos canais de venda: o balcão físico da loja, o telefone/WhatsApp, o site próprio (quando existe) e, cada vez mais, os aplicativos de entrega como iFood, 99Food e Uber. Apesar dessa multiplicidade de canais, a gestão do negócio costuma continuar apoiada em ferramentas fragmentadas — cadernos, planilhas eletrônicas isoladas, sistemas de PDV legados e controles manuais de estoque — que não conversam entre si.

Essa fragmentação gera divergências de estoque entre canais (um produto vendido no site pode não ter sido baixado no estoque físico, e vice-versa), dificuldade para consolidar relatórios gerenciais, retrabalho operacional e perda de vendas por indisponibilidade não identificada a tempo. Para o empresário que deseja abrir ou expandir uma distribuidora de bebidas, o custo e a complexidade de integrar múltiplos sistemas especializados (ERP, e-commerce, PDV, apps de entrega) costumam ser proibitivos, o que o empurra para soluções manuais ou parciais.

O **SuaAdega** nasce para resolver esse problema: uma plataforma única, na modalidade SaaS (Software as a Service) multi-tenant, que oferece a qualquer empresário do ramo de distribuição de bebidas — do pequeno empório de bairro à rede com múltiplas lojas — um sistema completo de gestão, com estoque unificado, múltiplos canais de venda (loja física, PDV, totens de autoatendimento e site) e integração nativa com as principais plataformas de entrega por aplicativo.

## Problema

Diante do exposto, o problema que este projeto busca resolver é: **distribuidoras de bebidas de pequeno e médio porte não possuem, hoje, uma solução de gestão acessível, unificada e distribuída que integre estoque, vendas multicanal (loja, PDV, totem, site) e marketplaces de entrega (iFood, 99Food, Uber) em um único sistema, o que gera divergência de estoque entre canais, retrabalho operacional, decisões gerenciais tomadas sem dados confiáveis e perda de competitividade frente a negócios que já operam de forma digitalizada.**

Uma descrição mais detalhada do problema, incluindo a análise da situação atual (cenário "como é hoje") e da situação desejada (cenário "como deveria ser"), está documentada em [02-Especificação do Problema](02-Especificacao-do-Problema.md).

## Objetivos

O objetivo geral deste projeto é desenvolver o **SuaAdega**, um sistema distribuído de gestão para distribuidoras de bebidas, estruturado em microsserviços de back-end com bancos de dados NoSQL, front-end web (administrativo e site de vendas) e front-end mobile (utilizado tanto como aplicativo quanto em modo totem/PDV nas lojas), permitindo cadastro, controle de estoque, vendas em loja, vendas pelo site, vendas via totem, integração com plataformas de entrega por aplicativo e emissão de relatórios e métricas gerenciais.

Como objetivos específicos, podemos destacar:

* Permitir que o empresário cadastre sua distribuidora, seus produtos, seus usuários (equipe) e suas lojas/pontos de venda na plataforma;
* Unificar o controle de estoque entre todos os canais de venda (loja física, PDV, totem e site), evitando divergências e vendas de produtos indisponíveis;
* Disponibilizar um front-end web para a administração do negócio (cadastro, estoque, relatórios) e para a venda on-line (site de e-commerce);
* Disponibilizar um front-end mobile que funcione tanto como aplicativo (para clientes e entregadores) quanto em modo totem/PDV, instalado em tablets ou terminais físicos nas lojas para autoatendimento e venda assistida;
* Preparar a arquitetura do sistema para se comunicar com as APIs do iFood, 99Food e Uber, permitindo o recebimento centralizado de pedidos feitos nesses aplicativos;
* Fornecer relatórios e métricas gerenciais (vendas por período, produtos mais vendidos, giro de estoque, desempenho por canal) que apoiem a tomada de decisão do empresário;
* Oferecer, como módulo não obrigatório, o cadastro e a gestão de entregadores próprios da loja, incluindo seus dados pessoais, tipo de veículo e carga máxima transportável, com um mecanismo simples de disponibilidade (login) para retirada de pedidos a serem entregues.

## Justificativa

O setor de bebidas é um dos segmentos mais pulverizados do varejo brasileiro, com forte presença de pequenos empreendedores. Ao mesmo tempo, o comportamento de consumo mudou de forma acelerada: o consumidor passou a esperar poder comprar tanto presencialmente quanto pela internet ou por aplicativos de entrega, com a mesma confiabilidade de estoque e preço.

Empresários que desejam abrir uma distribuidora de bebidas hoje enfrentam uma decisão difícil: adotar múltiplos sistemas especializados e pagar por integrações caras e complexas entre eles, ou operar de forma manual e fragmentada, absorvendo os riscos de divergência de estoque, vendas perdidas e falta de visibilidade gerencial. Nenhuma das duas opções é adequada para um negócio que precisa ser competitivo desde o primeiro dia.

A escolha por uma arquitetura distribuída baseada em microsserviços se justifica pela própria natureza multicanal do problema: cadastro, estoque, vendas em loja, vendas no site, vendas no PDV/totem, integração com marketplaces de entrega e relatórios são domínios com ritmos de evolução, cargas de uso e requisitos de disponibilidade diferentes entre si. Um serviço de estoque, por exemplo, precisa responder com baixíssima latência a múltiplos canais simultâneos, enquanto o serviço de relatórios pode processar dados de forma assíncrona. Bancos de dados NoSQL foram escolhidos por oferecerem a flexibilidade de esquema necessária para acomodar catálogos de produtos heterogêneos (bebidas com atributos muito distintos entre categorias, como volume, teor alcoólico, safra, retornabilidade de embalagem) e a escalabilidade horizontal exigida por um sistema que pode atender, simultaneamente, dezenas ou centenas de distribuidoras (tenants) com picos de uso concentrados (fins de semana, feriados, datas comemorativas).

Portanto, o desenvolvimento do SuaAdega se justifica pela oportunidade de oferecer, a um custo acessível e em uma única plataforma, a infraestrutura de gestão que hoje só está disponível para negócios que conseguem investir em múltiplos sistemas especializados e em integrações sob medida.

## Público-Alvo

O público-alvo do SuaAdega é composto, principalmente, por **empresários e empreendedores que possuem ou desejam abrir uma distribuidora de bebidas** — adegas, empórios, depósitos de bebidas e distribuidoras de pequeno e médio porte —, tipicamente com uma ou poucas lojas físicas, equipe enxuta e recursos limitados para investir em múltiplos sistemas de gestão.

Dentro de cada distribuidora cliente (tenant), o sistema também é utilizado por:

* **Gestores e administradores do negócio**, responsáveis pelo cadastro de produtos, definição de preços, acompanhamento de estoque e análise de relatórios;
* **Equipe operacional da loja** (vendedores, operadores de caixa/PDV, estoquistas), responsável pelo atendimento presencial e pela movimentação de estoque no dia a dia;
* **Consumidores finais**, que compram bebidas pelo site, pelo totem de autoatendimento na loja ou por aplicativos de entrega (iFood, 99Food, Uber) cujos pedidos são recebidos pelo SuaAdega;
* **Entregadores da própria loja** (público secundário, atendido pelo módulo não obrigatório de gestão de entregadores), que utilizam o sistema para sinalizar disponibilidade e retirar pedidos a serem entregues.

Não fazem parte do escopo inicial do público-alvo grandes redes atacadistas ou distribuidoras de grande porte com operação logística própria em escala industrial, cujas necessidades (frota própria, centros de distribuição regionais, integração com ERPs corporativos) extrapolam o escopo deste projeto.
