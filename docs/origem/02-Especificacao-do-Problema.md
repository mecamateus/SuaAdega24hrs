# Especificação do Problema

## Cenário Atual ("Como é hoje")

Uma distribuidora de bebidas de pequeno ou médio porte, hoje, tipicamente opera da seguinte forma:

1. O estoque é controlado por planilha eletrônica ou caderno, atualizado manualmente após cada venda ou recebimento de mercadoria;
2. A venda no balcão da loja é registrada em um sistema de PDV isolado (quando existe) ou em uma máquina de cartão simples, sem qualquer integração com o controle de estoque;
3. Quando a distribuidora possui site de vendas, ele é mantido por uma plataforma de e-commerce genérica, sem comunicação com o estoque físico da loja — o lojista precisa atualizar manualmente a quantidade disponível em ambos os lugares;
4. Pedidos recebidos por aplicativos de entrega (iFood, 99Food, Uber) chegam por meio de um tablet ou totem específico de cada aplicativo, totalmente desconectado do estoque e do PDV da loja — o atendente precisa "traduzir" manualmente o pedido do aplicativo para uma baixa de estoque, quando isso é feito;
5. Relatórios gerenciais, quando existem, são montados manualmente a partir de exportações de cada sistema isolado, consumindo tempo do empresário e frequentemente contendo dados desatualizados ou inconsistentes;
6. A entrega de pedidos feitos diretamente pela loja (fora dos aplicativos de terceiros) depende de entregadores informais, sem controle de disponibilidade, capacidade de carga ou histórico de entregas.

## Árvore de Causas e Efeitos

| Causa raiz | Problema decorrente | Impacto no negócio |
|---|---|---|
| Estoque controlado de forma manual e isolada por canal | Divergência entre o estoque real e o estoque informado em cada canal de venda | Vendas de produtos indisponíveis ("ruptura invisível"), cancelamentos e insatisfação do cliente |
| Ausência de integração entre site, PDV/loja e totem | Necessidade de atualização manual e redundante de preços e disponibilidade em múltiplos lugares | Erros de preço, retrabalho da equipe, atraso na atualização de promoções |
| Ausência de integração nativa com iFood, 99Food e Uber | Pedidos de aplicativos tratados manualmente, sem baixa automática de estoque | Risco de aceitar pedidos sem estoque real, atrasos no preparo, avaliações negativas nos apps |
| Dados de vendas espalhados em sistemas que não conversam entre si | Impossibilidade de gerar relatórios consolidados e confiáveis em tempo hábil | Decisões gerenciais tomadas "no feeling", sem visibilidade de quais produtos/canais realmente dão lucro |
| Ausência de um cadastro estruturado de entregadores próprios | Falta de controle sobre quem está disponível, qual veículo/capacidade tem cada entregador | Atrasos na entrega, sobrecarga ou ociosidade mal distribuída entre entregadores |
| Custo elevado de sistemas especializados integrados (ERP + e-commerce + PDV + integrador de apps) | Pequenos empresários não conseguem digitalizar a operação de ponta a ponta | Perda de competitividade frente a negócios já digitalizados; barreira de entrada para novos empreendedores |

## Cenário Desejado ("Como deveria ser")

Com o SuaAdega, espera-se que a operação de uma distribuidora de bebidas passe a funcionar da seguinte forma:

1. O estoque é único e centralizado no back-end distribuído do sistema, refletido em tempo real (ou near real-time) em todos os canais: loja física, PDV, totem, site e pedidos recebidos via iFood, 99Food e Uber;
2. Uma venda realizada em qualquer canal gera, automaticamente, a baixa correspondente no estoque, visível para todos os demais canais imediatamente;
3. Pedidos recebidos pelas APIs de iFood, 99Food e Uber chegam diretamente ao sistema, já integrados ao fluxo de preparo e baixa de estoque, sem digitação manual;
4. O empresário acompanha, em um único painel, métricas consolidadas de vendas por canal, produtos mais vendidos, giro e ruptura de estoque, sem precisar cruzar planilhas manualmente;
5. Caso deseje, o empresário cadastra seus próprios entregadores (dados pessoais, tipo de veículo, capacidade de carga) e passa a controlar, de forma simples, quais pedidos feitos diretamente pela loja (fora dos apps de terceiros) estão disponíveis para retirada por entregadores logados e disponíveis;
6. O sistema é acessível como um serviço (SaaS multi-tenant), permitindo que qualquer novo empresário do ramo comece a operar de forma digitalizada rapidamente, sem precisar montar e integrar múltiplos sistemas por conta própria.

## Delimitação do Escopo (Nesta Etapa)

Esta primeira etapa do projeto tem caráter de **especificação e documentação**. Não estão no escopo desta entrega:

* A implementação de código-fonte dos microsserviços, do front-end web ou do front-end mobile;
* A integração efetiva com as APIs do iFood, 99Food e Uber — nesta etapa, apenas a **preparação arquitetural** para essa comunicação é especificada (ver [04-Arquitetura-Distribuida.md](04-Arquitetura-Distribuida.md));
* A implementação de geolocalização em mapa para o entregador, que foi explicitamente definida como fora de escopo por questões de segurança do entregador;
* Funcionalidades voltadas a grandes redes atacadistas com logística própria em escala industrial.

## Stakeholders Impactados

| Stakeholder | Como é impactado pelo problema | Como se beneficia da solução |
|---|---|---|
| Empresário/dono da distribuidora | Perde vendas, tempo e visibilidade gerencial | Ganha um sistema único, acessível e completo para operar o negócio |
| Equipe de loja (vendedores, estoquistas) | Executa tarefas manuais e redundantes de atualização de estoque | Passa a operar em um único sistema integrado, com menos retrabalho |
| Cliente final | Encontra produtos indisponíveis não sinalizados, sofre com atrasos e cancelamentos | Tem uma experiência de compra confiável em qualquer canal (loja, site, totem, apps) |
| Entregador da loja | Não possui controle formal de disponibilidade e carga | Passa a ter um cadastro próprio e um fluxo simples de disponibilidade para retirada de pedidos |
| Plataformas de entrega (iFood, 99Food, Uber) | Recebem pedidos que, do lado da loja, são tratados manualmente, aumentando o risco de erro | Passam a se comunicar com um sistema preparado para processar pedidos de forma estruturada |
