# Documentação da Arquitetura Distribuída

## Visão Geral

O SuaAdega é projetado como um **sistema distribuído baseado em microsserviços**, com persistência **poliglota em bancos de dados NoSQL**, comunicação **síncrona via API Gateway** para requisições de front-end e **assíncrona orientada a eventos** para a integração entre serviços de back-end. A plataforma opera em modelo **multi-tenant**: cada distribuidora de bebidas cadastrada (tenant) tem seus dados logicamente isolados dentro da mesma infraestrutura compartilhada.

Essa escolha arquitetural decorre diretamente dos requisitos levantados em [02-Especificação do Problema](02-Especificacao-do-Problema.md): múltiplos canais de venda (loja, PDV, totem, site, marketplaces) precisam compartilhar um estoque único e consistente, com domínios de negócio (estoque, vendas, catálogo, entregadores, integrações externas, relatórios) que evoluem e escalam de forma independente.

## Diagrama de Contexto (C4 — Nível 1)

```mermaid
C4Context
title Diagrama de Contexto - SuaAdega

Person(admin, "Administrador da Distribuidora", "Gerencia produtos, estoque e equipe")
Person(estoquista, "Operador de Estoque", "Registra entradas/saídas")
Person(vendedor, "Vendedor / Operador de PDV", "Realiza vendas na loja")
Person(cliente, "Cliente Final", "Compra pelo site, totem ou app")
Person(entregador, "Entregador da Loja", "Retira e entrega pedidos")

System(suaadega, "SuaAdega", "Plataforma SaaS multi-tenant de gestão para distribuidoras de bebidas")

System_Ext(ifood, "iFood", "Marketplace de pedidos")
System_Ext(food99, "99Food", "Marketplace de pedidos")
System_Ext(uber, "Uber", "Marketplace de pedidos / entrega")
System_Ext(pagamento, "Gateway de Pagamento", "Processamento de pagamentos online")

Rel(admin, suaadega, "Administra distribuidora, estoque e relatórios")
Rel(estoquista, suaadega, "Movimenta estoque")
Rel(vendedor, suaadega, "Registra vendas via PDV/Totem")
Rel(cliente, suaadega, "Compra via site, totem ou app")
Rel(entregador, suaadega, "Sinaliza disponibilidade e retira pedidos")

Rel(suaadega, ifood, "Recebe pedidos via API/Webhook")
Rel(suaadega, food99, "Recebe pedidos via API/Webhook")
Rel(suaadega, uber, "Recebe pedidos via API/Webhook")
Rel(suaadega, pagamento, "Processa pagamentos")
```

## Diagrama de Containers / Microsserviços (C4 — Nível 2)

```mermaid
flowchart TB
    subgraph Clientes["Pontos de Acesso"]
        WEBADMIN["Front-end Web - Painel Administrativo"]
        WEBSITE["Front-end Web - Site de Vendas (E-commerce)"]
        MOBILEAPP["Front-end Mobile - App Cliente/Entregador"]
        PDVTOTEM["Front-end Mobile - Modo PDV / Totem (loja)"]
    end

    GATEWAY["API Gateway\n(autenticação, roteamento, rate limiting)"]

    subgraph Servicos["Microsserviços de Back-end"]
        IAM["Identidade e Acesso (IAM)"]
        TENANT["Tenants / Distribuidoras"]
        CATALOGO["Catálogo de Produtos"]
        ESTOQUE["Estoque"]
        VENDAS["Vendas / Pedidos"]
        PAGAMENTO["Pagamentos"]
        INTEGRACAO["Integração com Marketplaces\n(iFood / 99Food / Uber)"]
        ENTREGADOR["Entregadores"]
        RELATORIOS["Relatórios e Métricas"]
        NOTIFICACAO["Notificações"]
    end

    BROKER["Message Broker\n(eventos assíncronos)"]

    subgraph Dados["Persistência Poliglota (NoSQL)"]
        MONGOIAM[("MongoDB - Usuários/Perfis")]
        MONGOTENANT[("MongoDB - Tenants/Lojas")]
        MONGOCAT[("MongoDB - Catálogo")]
        ES[("Elasticsearch - Busca de Produtos")]
        CASSESTOQUE[("Cassandra/DynamoDB-like - Estoque")]
        REDIS[("Redis - Cache/Sessões/Saldo em tempo real")]
        MONGOVENDAS[("MongoDB - Pedidos")]
        MONGOPAG[("MongoDB - Transações")]
        MONGOINT[("MongoDB - Mapeamento de Pedidos Externos")]
        MONGOENTREGA[("MongoDB - Entregadores")]
        ANALYTICS[("Banco Analítico NoSQL - Métricas Agregadas")]
    end

    EXT_IFOOD["API iFood"]
    EXT_99["API 99Food"]
    EXT_UBER["API Uber"]
    EXT_PAG["Gateway de Pagamento"]

    WEBADMIN --> GATEWAY
    WEBSITE --> GATEWAY
    MOBILEAPP --> GATEWAY
    PDVTOTEM --> GATEWAY

    GATEWAY --> IAM
    GATEWAY --> TENANT
    GATEWAY --> CATALOGO
    GATEWAY --> ESTOQUE
    GATEWAY --> VENDAS
    GATEWAY --> PAGAMENTO
    GATEWAY --> ENTREGADOR
    GATEWAY --> RELATORIOS

    IAM --> MONGOIAM
    IAM --> REDIS
    TENANT --> MONGOTENANT
    CATALOGO --> MONGOCAT
    CATALOGO --> ES
    ESTOQUE --> CASSESTOQUE
    ESTOQUE --> REDIS
    VENDAS --> MONGOVENDAS
    PAGAMENTO --> MONGOPAG
    PAGAMENTO --> EXT_PAG
    INTEGRACAO --> MONGOINT
    ENTREGADOR --> MONGOENTREGA
    RELATORIOS --> ANALYTICS

    INTEGRACAO <--> EXT_IFOOD
    INTEGRACAO <--> EXT_99
    INTEGRACAO <--> EXT_UBER

    VENDAS -- publica evento VendaRealizada --> BROKER
    ESTOQUE -- publica evento EstoqueBaixo --> BROKER
    INTEGRACAO -- publica evento PedidoExternoRecebido --> BROKER
    ENTREGADOR -- publica evento PedidoDisponivelParaRetirada --> BROKER

    BROKER -- consome --> ESTOQUE
    BROKER -- consome --> VENDAS
    BROKER -- consome --> RELATORIOS
    BROKER -- consome --> NOTIFICACAO
    BROKER -- consome --> ENTREGADOR
```

## Microsserviços e Persistência

A tabela a seguir descreve a responsabilidade de cada microsserviço e a justificativa para o banco de dados NoSQL escolhido.

| Microsserviço | Responsabilidade | Banco NoSQL | Justificativa da escolha |
|---|---|---|---|
| Identidade e Acesso (IAM) | Autenticação, autorização e gestão de perfis de usuário (multi-tenant) | MongoDB + Redis | MongoDB acomoda perfis de usuário com atributos variáveis por tipo de ator (vendedor, entregador etc.); Redis armazena sessões/tokens com baixa latência |
| Tenants / Distribuidoras | Cadastro de distribuidoras (tenants), lojas e configurações gerais | MongoDB | Estrutura de configuração por tenant varia bastante (formas de pagamento aceitas, integrações ativas), favorecendo esquema flexível orientado a documentos |
| Catálogo de Produtos | Cadastro de produtos, categorias e atributos (volume, teor alcoólico, retornabilidade etc.) | MongoDB + Elasticsearch | Bebidas de categorias diferentes têm atributos muito distintos entre si (schema flexível do MongoDB); Elasticsearch garante busca textual rápida no site/app |
| Estoque | Saldo de estoque por produto/loja/tenant, movimentações, reservas de venda | Cassandra (ou serviço equivalente tipo DynamoDB) + Redis | Alto volume de escritas concorrentes vindas de múltiplos canais simultâneos exige um banco otimizado para escrita distribuída e contadores; Redis mantém o saldo "quente" em cache para leitura em milissegundos no PDV/totem |
| Vendas / Pedidos | Registro de pedidos de todos os canais (loja, PDV, totem, site, marketplaces) | MongoDB | Documento de pedido varia conforme o canal de origem (ex.: pedido de marketplace carrega campos que um pedido de balcão não tem) |
| Pagamentos | Registro de transações e status de pagamento | MongoDB | Histórico de transações como documentos, com integração a gateways de pagamento externos |
| Integração com Marketplaces | Adaptação dos formatos de pedido do iFood, 99Food e Uber para o formato interno do SuaAdega | MongoDB | Armazena o mapeamento entre o pedido externo (formato de cada plataforma) e o pedido interno, com estrutura que varia por plataforma |
| Entregadores | Cadastro de entregadores da loja (dados pessoais, veículo, carga máxima) e status de disponibilidade | MongoDB | Módulo não obrigatório, com volume de dados menor e estrutura simples orientada a documento |
| Relatórios e Métricas | Agregações de vendas, estoque e desempenho por canal | Banco orientado a colunas/analítico (ex.: Cassandra) alimentado por eventos | Otimizado para consultas agregadas de grande volume de eventos históricos, sem sobrecarregar os bancos operacionais |
| Notificações | Envio de notificações (push, e-mail) para clientes, equipe e entregadores | Redis (filas) | Baixa latência para processamento de filas de notificação |

## Multi-tenancy

Cada documento persistido nos bancos operacionais carrega um campo `tenant_id`, que identifica a distribuidora proprietária daquele dado. O isolamento entre tenants é garantido em duas camadas:

1. **Camada de aplicação**: todo serviço de back-end injeta e valida o `tenant_id` do usuário autenticado (obtido via IAM) em toda consulta e escrita, impedindo o acesso cruzado entre tenants;
2. **Camada de dados**: os bancos utilizam índices por `tenant_id` para garantir performance e, em tenants de maior volume, é possível evoluir para uma estratégia de *sharding* dedicado por tenant, sem impacto na camada de aplicação.

O Administrador da Plataforma SuaAdega (ver [03-Perfis-de-Usuarios-e-Personas.md](03-Perfis-de-Usuarios-e-Personas.md)) opera em um nível acima dos tenants, com visão operacional da saúde da plataforma, mas sem acesso direto aos dados de negócio de cada distribuidora.

## Comunicação entre Serviços

* **Síncrona**: front-ends (web e mobile) se comunicam exclusivamente com o **API Gateway**, responsável por autenticação, roteamento para o microsserviço correto, *rate limiting* e agregação de respostas quando necessário. A comunicação entre o Gateway e os microsserviços, e entre microsserviços quando uma resposta imediata é necessária (ex.: verificar saldo de estoque antes de confirmar uma venda), é feita via **REST/HTTP** (ou gRPC, para chamadas internas de maior desempenho).
* **Assíncrona**: eventos de negócio (ex.: `VendaRealizada`, `EstoqueBaixo`, `PedidoExternoRecebido`, `PedidoDisponivelParaRetirada`) são publicados em um **message broker** (ex.: Kafka ou RabbitMQ) e consumidos pelos serviços interessados. Esse padrão desacopla os serviços entre si e permite que, por exemplo, o serviço de Relatórios e o serviço de Notificações reajam a uma venda sem que o serviço de Vendas precise conhecê-los diretamente.

### Fluxo de Exemplo: Venda Registrada no PDV/Totem

```mermaid
sequenceDiagram
    participant PDV as Front-end Mobile (PDV/Totem)
    participant GW as API Gateway
    participant V as Serviço de Vendas
    participant E as Serviço de Estoque
    participant B as Message Broker
    participant R as Serviço de Relatórios
    participant N as Serviço de Notificações

    PDV->>GW: Registrar venda (itens, tenant_id, loja)
    GW->>V: Encaminha requisição autenticada
    V->>E: Verifica e reserva estoque (síncrono)
    E-->>V: Estoque confirmado
    V->>V: Persiste pedido (MongoDB)
    V->>B: Publica evento VendaRealizada
    B-->>E: Consome evento (baixa definitiva de estoque)
    B-->>R: Consome evento (atualiza métricas)
    B-->>N: Consome evento (notifica, se aplicável)
    V-->>GW: Confirmação da venda
    GW-->>PDV: Venda concluída
```

### Fluxo de Exemplo: Pedido Recebido via iFood/99Food/Uber

```mermaid
sequenceDiagram
    participant EXT as Plataforma Externa (iFood/99Food/Uber)
    participant INT as Serviço de Integração com Marketplaces
    participant E as Serviço de Estoque
    participant V as Serviço de Vendas
    participant B as Message Broker

    EXT->>INT: Webhook - novo pedido
    INT->>INT: Traduz payload da plataforma para o formato interno
    INT->>E: Verifica disponibilidade de estoque
    alt Estoque disponível
        INT->>V: Cria pedido interno (canal = marketplace)
        V->>B: Publica evento VendaRealizada
        INT-->>EXT: Confirma aceite do pedido
    else Estoque indisponível
        INT-->>EXT: Recusa/ajusta pedido
    end
```

## Preparação para Integração com iFood, 99Food e Uber

Como definido nos objetivos do projeto, o SuaAdega deve estar **preparado para se comunicar** com as APIs dessas plataformas para o recebimento de pedidos. A arquitetura isola essa responsabilidade no **Serviço de Integração com Marketplaces**, que atua como uma camada *anti-corruption layer*: cada plataforma externa tem um adaptador próprio (ex.: `AdapterIfood`, `Adapter99Food`, `AdapterUber`), responsável por traduzir o formato de pedido daquela plataforma para o modelo interno único de pedido do SuaAdega. Essa separação garante que:

* A entrada de uma nova plataforma de entrega no futuro exija apenas um novo adaptador, sem alterar os demais serviços;
* Mudanças na API de uma plataforma externa impactem apenas seu adaptador correspondente;
* O núcleo do sistema (Vendas, Estoque, Relatórios) trabalhe sempre com um único formato de pedido, independentemente da origem.

Nesta etapa do projeto, a integração é especificada arquiteturalmente (contratos de entrada/saída do serviço, eventos publicados); a implementação efetiva das credenciais e chamadas às APIs de iFood, 99Food e Uber está fora do escopo desta primeira entrega.

## Front-ends

| Front-end | Tecnologia sugerida | Público | Uso |
|---|---|---|---|
| Web — Painel Administrativo | Aplicação web responsiva (ex.: React/Next.js) | Administrador da Distribuidora, Operador de Estoque | Cadastro, estoque, relatórios e configurações |
| Web — Site de Vendas (E-commerce) | Aplicação web responsiva | Cliente Final | Compra on-line de produtos |
| Mobile — App Cliente/Entregador | Aplicativo mobile multiplataforma (ex.: React Native/Flutter) | Cliente Final, Entregador da Loja | Compra pelo celular; para o entregador, login de disponibilidade e retirada de pedidos |
| Mobile — Modo PDV/Totem | Mesma base mobile, executada em modo terminal fixo (tablet/totem na loja) | Vendedor/Operador de PDV, Cliente Final (autoatendimento) | Venda assistida no balcão ou autoatendimento no totem físico da loja |

O front-end mobile é construído sobre uma base única de código, com um **modo de operação PDV/Totem** habilitado quando o aplicativo é instalado em um terminal fixo da loja (tablet ou totem), diferenciando-se do modo padrão do aplicativo do cliente/entregador por interface, permissões e fluxo de uso.

## Infraestrutura e Implantação (visão inicial)

* Cada microsserviço é empacotado como um contêiner independente, permitindo escalabilidade horizontal isolada por serviço (ex.: escalar o serviço de Estoque em datas de pico sem escalar os demais);
* Um orquestrador de contêineres (ex.: Kubernetes) é responsável pelo ciclo de vida, auto-scaling e recuperação de falhas dos serviços;
* Um API Gateway concentra autenticação e roteamento externo, reduzindo a superfície de exposição direta dos microsserviços;
* Observabilidade (logs centralizados, métricas e *tracing* distribuído) é tratada como requisito transversal a todos os serviços, permitindo à equipe da plataforma diagnosticar problemas que atravessam múltiplos serviços (ver requisitos não funcionais em [05-Requisitos-Funcionais-e-Nao-Funcionais.md](05-Requisitos-Funcionais-e-Nao-Funcionais.md)).

Detalhes de infraestrutura de nuvem, pipelines de CI/CD e topologia de rede serão aprofundados em etapas posteriores do projeto, à medida que a implementação avançar.
