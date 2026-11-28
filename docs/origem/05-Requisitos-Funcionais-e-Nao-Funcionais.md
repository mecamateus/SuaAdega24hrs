# Requisitos Funcionais e Não Funcionais

Os requisitos abaixo foram levantados a partir do contexto documentado em [01-Documento-de-Contexto.md](01-Documento-de-Contexto.md), do problema detalhado em [02-Especificacao-do-Problema.md](02-Especificacao-do-Problema.md), dos perfis e personas em [03-Perfis-de-Usuarios-e-Personas.md](03-Perfis-de-Usuarios-e-Personas.md) e da arquitetura distribuída proposta em [04-Arquitetura-Distribuida.md](04-Arquitetura-Distribuida.md).

## Requisitos Funcionais

### Cadastro e Administração (Tenant, Equipe, Produtos)

| ID | Descrição do Requisito | Prioridade |
|---|---|---|
| RF-01 | A aplicação deve permitir que um empresário cadastre sua distribuidora (tenant) na plataforma. | ALTA |
| RF-02 | A aplicação deve permitir o cadastro de uma ou mais lojas/pontos de venda vinculados a uma distribuidora. | ALTA |
| RF-03 | A aplicação deve permitir o cadastro de usuários da equipe (vendedores, estoquistas, administradores) com perfis de acesso distintos. | ALTA |
| RF-04 | A aplicação deve permitir o cadastro de produtos, incluindo atributos específicos de bebidas (volume, teor alcoólico, categoria, retornabilidade de embalagem, fornecedor). | ALTA |
| RF-05 | A aplicação deve permitir a organização de produtos em categorias e subcategorias. | MÉDIA |
| RF-06 | A aplicação deve permitir o cadastro de fornecedores. | MÉDIA |
| RF-07 | A aplicação deve garantir que os dados de cada distribuidora (tenant) sejam isolados dos dados das demais distribuidoras cadastradas na plataforma. | ALTA |
| RF-08 | A aplicação deve permitir que o Administrador da Plataforma ative, suspenda ou monitore tenants cadastrados. | MÉDIA |

### Estoque

| ID | Descrição do Requisito | Prioridade |
|---|---|---|
| RF-09 | A aplicação deve permitir o registro de entrada de produtos (recebimento de fornecedores) no estoque. | ALTA |
| RF-10 | A aplicação deve permitir o registro de saída, perda ou quebra de produtos do estoque. | ALTA |
| RF-11 | A aplicação deve manter um saldo de estoque único e consistente, compartilhado entre todos os canais de venda (loja, PDV, totem, site, marketplaces). | ALTA |
| RF-12 | A aplicação deve dar baixa automática no estoque a cada venda concluída, independentemente do canal de origem. | ALTA |
| RF-13 | A aplicação deve emitir um alerta quando o estoque de um produto atingir um nível mínimo configurado. | ALTA |
| RF-14 | A aplicação deve permitir a transferência de produtos entre lojas de uma mesma distribuidora, quando houver mais de uma loja cadastrada. | BAIXA |
| RF-15 | A aplicação deve permitir a consulta do saldo de estoque por produto, categoria e loja. | MÉDIA |

### Vendas — Loja, PDV, Totem e Site

| ID | Descrição do Requisito | Prioridade |
|---|---|---|
| RF-16 | A aplicação deve permitir o registro de uma venda realizada no balcão da loja (venda assistida por vendedor). | ALTA |
| RF-17 | A aplicação deve permitir o registro de uma venda realizada em modo totem de autoatendimento pelo próprio cliente na loja física. | ALTA |
| RF-18 | A aplicação deve permitir a venda de produtos por meio de um site de e-commerce da distribuidora, com carrinho de compras e finalização de pedido on-line. | ALTA |
| RF-19 | A aplicação deve permitir a aplicação de diferentes formas de pagamento na venda (dinheiro, cartão, PIX), conforme o canal. | ALTA |
| RF-20 | A aplicação deve permitir a aplicação de descontos em uma venda, respeitando limites configurados por perfil de usuário. | MÉDIA |
| RF-21 | A aplicação deve apresentar, para cada produto, imagem, preço e disponibilidade em tempo real, em qualquer canal de venda. | ALTA |
| RF-22 | A aplicação deve oferecer funcionalidade de busca e filtro de produtos por nome, categoria e outros atributos no site e no totem. | ALTA |
| RF-23 | A aplicação deve permitir ao vendedor/operador de PDV visualizar os pedidos pendentes de preparo, independentemente do canal em que foram originados. | MÉDIA |
| RF-24 | A aplicação deve permitir ao cliente final consultar o status do seu pedido após a compra. | MÉDIA |

### Integração com Plataformas de Entrega (iFood, 99Food, Uber)

| ID | Descrição do Requisito | Prioridade |
|---|---|---|
| RF-25 | A aplicação deve prover um serviço de integração capaz de receber pedidos originados nas plataformas iFood, 99Food e Uber. | ALTA |
| RF-26 | A aplicação deve traduzir o formato de pedido de cada plataforma externa para um modelo de pedido único e interno do sistema. | ALTA |
| RF-27 | A aplicação deve verificar a disponibilidade de estoque antes de confirmar o aceite de um pedido recebido de uma plataforma externa. | ALTA |
| RF-28 | A aplicação deve permitir que o Administrador da Distribuidora habilite ou desabilite, individualmente, a integração com cada plataforma de entrega (iFood, 99Food, Uber). | MÉDIA |
| RF-29 | A aplicação deve registrar o canal de origem (loja, PDV, totem, site, iFood, 99Food, Uber) em todo pedido, para fins de relatório. | ALTA |

### Entregadores (Módulo Não Obrigatório)

| ID | Descrição do Requisito | Prioridade |
|---|---|---|
| RF-30 | A aplicação deve permitir o cadastro de entregadores da loja, incluindo dados pessoais, tipo de veículo e carga máxima que pode ser transportada. | MÉDIA |
| RF-31 | A aplicação deve permitir que o entregador faça login para sinalizar disponibilidade para retirada de pedidos. | MÉDIA |
| RF-32 | A aplicação deve apresentar ao entregador disponível os pedidos da loja aguardando retirada para entrega. | MÉDIA |
| RF-33 | A aplicação deve permitir o registro da retirada e da confirmação de entrega de um pedido pelo entregador. | MÉDIA |
| RF-34 | A aplicação não deve realizar rastreamento por geolocalização em mapa do entregador, por definição explícita de escopo relacionada à sua segurança. | ALTA |

### Relatórios e Métricas

| ID | Descrição do Requisito | Prioridade |
|---|---|---|
| RF-35 | A aplicação deve apresentar relatórios de vendas por período (dia, semana, mês). | ALTA |
| RF-36 | A aplicação deve apresentar relatório de produtos mais vendidos. | ALTA |
| RF-37 | A aplicação deve apresentar relatório de desempenho de vendas por canal (loja, PDV, totem, site, iFood, 99Food, Uber). | ALTA |
| RF-38 | A aplicação deve apresentar indicadores de giro e ruptura de estoque. | MÉDIA |
| RF-39 | A aplicação deve permitir a exportação de relatórios (ex.: CSV/PDF) para uso externo pelo empresário. | BAIXA |

**Prioridade: Alta / Média / Baixa.*

## Requisitos Não Funcionais

| ID | Descrição do Requisito | Prioridade |
|---|---|---|
| RNF-01 | O back-end deve ser estruturado em microsserviços independentes, permitindo escalabilidade horizontal isolada por serviço. | ALTA |
| RNF-02 | Os dados de negócio devem ser persistidos em bancos de dados NoSQL, escolhidos conforme o padrão de acesso e volume de cada serviço (ver [04-Arquitetura-Distribuida.md](04-Arquitetura-Distribuida.md)). | ALTA |
| RNF-03 | O sistema deve garantir o isolamento lógico dos dados entre diferentes tenants (distribuidoras), mesmo operando em infraestrutura compartilhada. | ALTA |
| RNF-04 | A consulta de disponibilidade e preço de produto no PDV/totem deve responder em tempo compatível com o uso em balcão de loja (baixa latência, da ordem de poucos segundos no pior caso). | ALTA |
| RNF-05 | O front-end web (painel administrativo e site) deve ser responsivo, permitindo uso adequado em desktops, tablets e smartphones. | ALTA |
| RNF-06 | O front-end mobile deve funcionar tanto em modo aplicativo pessoal (cliente/entregador) quanto em modo terminal fixo (PDV/totem), a partir de uma base de código única. | ALTA |
| RNF-07 | O sistema deve garantir a atualização do estoque entre canais em tempo próximo ao real (near real-time), minimizando a janela de divergência entre a venda em um canal e sua reflexão nos demais. | ALTA |
| RNF-08 | A comunicação entre microsserviços e o tratamento de eventos de negócio (ex.: venda realizada) deve seguir um modelo orientado a eventos, via message broker, para desacoplamento entre serviços. | ALTA |
| RNF-09 | O sistema deve tratar dados pessoais de clientes, equipe e entregadores em conformidade com a Lei Geral de Proteção de Dados (LGPD). | ALTA |
| RNF-10 | O acesso a cada funcionalidade do sistema deve respeitar o perfil e as permissões do usuário autenticado (controle de acesso baseado em perfil). | ALTA |
| RNF-11 | O sistema deve registrar logs centralizados dos microsserviços, permitindo rastreabilidade de falhas que atravessem múltiplos serviços (observabilidade/tracing distribuído). | MÉDIA |
| RNF-12 | A arquitetura deve prever adaptadores independentes por plataforma de entrega (iFood, 99Food, Uber), de forma que a adição de uma nova plataforma não exija alteração nos demais serviços. | MÉDIA |
| RNF-13 | O sistema deve ser compatível com os principais navegadores do mercado (Google Chrome, Firefox, Microsoft Edge, Safari) para os front-ends web. | ALTA |
| RNF-14 | O sistema deve ter bom nível de contraste e acessibilidade nas telas destinadas ao uso em totem de autoatendimento pelo cliente final. | MÉDIA |
| RNF-15 | O sistema deve prever estratégia de backup e recuperação de dados para os bancos NoSQL utilizados pelos microsserviços críticos (estoque, vendas, pagamentos). | MÉDIA |
| RNF-16 | A infraestrutura deve suportar a implantação dos microsserviços em contêineres orquestrados, possibilitando auto-scaling em períodos de pico de demanda (ex.: fins de semana, feriados). | MÉDIA |

**Prioridade: Alta / Média / Baixa.*
