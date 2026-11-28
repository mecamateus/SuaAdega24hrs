# Perfis de Usuários, Necessidades e Personas

O SuaAdega é uma plataforma multi-tenant: cada distribuidora de bebidas que contrata o sistema é um **tenant** independente, com seus próprios produtos, estoque, equipe e clientes. Dentro dessa estrutura, foram identificados seis perfis de usuário, descritos a seguir.

## Perfis de Usuários

<table>
<tbody>
<tr>
<th colspan="2">Perfil 1: Administrador da Distribuidora (dono/gestor do tenant)</th>
</tr>
<tr>
<td width="180px"><b>Descrição</b></td>
<td width="600px">
Empresário dono da distribuidora de bebidas ou gestor por ele designado. É quem contrata o SuaAdega, cadastra a loja/tenant e administra usuários, produtos e configurações gerais do negócio.
</td>
</tr>
<tr>
<td><b>Necessidades</b></td>
<td>
1. Cadastrar sua distribuidora, lojas/pontos de venda e produtos de forma simples e rápida;<br>
2. Cadastrar e gerenciar a equipe (vendedores, estoquistas, entregadores) e suas permissões de acesso;<br>
3. Visualizar estoque consolidado de todos os canais (loja, PDV, totem, site, apps de entrega) em tempo real;<br>
4. Acompanhar relatórios e métricas de vendas, produtos mais vendidos e desempenho por canal;<br>
5. Configurar a integração com iFood, 99Food e Uber sem depender de conhecimento técnico avançado;<br>
6. Ter confiança de que os dados do seu negócio estão isolados e seguros em relação a outros tenants da plataforma.
</td>
</tr>
</tbody>
</table>

<table>
<tbody>
<tr>
<th colspan="2">Perfil 2: Operador de Estoque</th>
</tr>
<tr>
<td width="180px"><b>Descrição</b></td>
<td width="600px">
Funcionário responsável por registrar entradas (compras/recebimentos de fornecedores), saídas, perdas, trocas e conferências de estoque no dia a dia da distribuidora.
</td>
</tr>
<tr>
<td><b>Necessidades</b></td>
<td>
1. Registrar entrada de mercadorias de fornecedores de forma rápida (idealmente com leitura de código de barras);<br>
2. Registrar perdas, quebras e trocas de produtos;<br>
3. Ser alertado automaticamente quando um produto atingir o estoque mínimo;<br>
4. Consultar a posição de estoque por produto, categoria ou loja;<br>
5. Realizar transferência de produtos entre lojas/pontos de venda da mesma distribuidora, quando aplicável.
</td>
</tr>
</tbody>
</table>

<table>
<tbody>
<tr>
<th colspan="2">Perfil 3: Vendedor / Operador de PDV</th>
</tr>
<tr>
<td width="180px"><b>Descrição</b></td>
<td width="600px">
Funcionário que atende o cliente no balcão da loja física, opera o caixa (PDV) e, eventualmente, auxilia clientes no uso do totem de autoatendimento.
</td>
</tr>
<tr>
<td><b>Necessidades</b></td>
<td>
1. Registrar vendas rapidamente, com baixa automática de estoque;<br>
2. Consultar disponibilidade e preço de produtos em tempo real durante o atendimento;<br>
3. Aplicar descontos e formas de pagamento diversas (dinheiro, cartão, PIX) dentro dos limites autorizados;<br>
4. Visualizar pedidos recebidos pelo site, totem e aplicativos de entrega que precisam ser preparados/separados;<br>
5. Interface simples e rápida, adequada para uso em terminais físicos de loja (PDV/totem).
</td>
</tr>
</tbody>
</table>

<table>
<tbody>
<tr>
<th colspan="2">Perfil 4: Cliente Final</th>
</tr>
<tr>
<td width="180px"><b>Descrição</b></td>
<td width="600px">
Consumidor que compra bebidas de uma distribuidora cliente do SuaAdega, seja presencialmente (loja/totem), pelo site da distribuidora, ou por aplicativos de entrega (iFood, 99Food, Uber).
</td>
</tr>
<tr>
<td><b>Necessidades</b></td>
<td>
1. Encontrar facilmente os produtos desejados, com informação confiável de disponibilidade e preço;<br>
2. Comprar pelo canal de sua preferência (loja, totem de autoatendimento, site ou app de entrega) com a mesma confiabilidade;<br>
3. Ser informado sobre o status do pedido, especialmente quando envolver entrega;<br>
4. Ter suas informações pessoais e de pagamento tratadas com segurança.
</td>
</tr>
</tbody>
</table>

<table>
<tbody>
<tr>
<th colspan="2">Perfil 5: Entregador da Loja (módulo não obrigatório)</th>
</tr>
<tr>
<td width="180px"><b>Descrição</b></td>
<td width="600px">
Pessoa cadastrada pela distribuidora para realizar entregas de pedidos feitos diretamente pela loja (fora dos aplicativos de terceiros, que possuem seus próprios entregadores). Fica disponível para retirada de pedidos ao efetuar login no sistema.
</td>
</tr>
<tr>
<td><b>Necessidades</b></td>
<td>
1. Ter seus dados pessoais, tipo de veículo e carga máxima suportada cadastrados no sistema;<br>
2. Sinalizar disponibilidade (ficar "on-line") ao iniciar o turno de trabalho, por meio de login;<br>
3. Visualizar, quando disponível, os pedidos da loja que precisam ser retirados e entregues;<br>
4. Registrar a confirmação de retirada e de entrega do pedido;<br>
5. Ter sua privacidade e segurança preservadas — o projeto explicitamente não prevê, nesta fase, rastreamento por geolocalização em mapa.
</td>
</tr>
</tbody>
</table>

<table>
<tbody>
<tr>
<th colspan="2">Perfil 6: Administrador da Plataforma SuaAdega</th>
</tr>
<tr>
<td width="180px"><b>Descrição</b></td>
<td width="600px">
Equipe responsável pela operação do SuaAdega como produto SaaS, com visão sobre todos os tenants (distribuidoras) cadastrados na plataforma, sem acesso aos dados de negócio de cada uma.
</td>
</tr>
<tr>
<td><b>Necessidades</b></td>
<td>
1. Cadastrar, ativar/suspender e monitorar a saúde de cada tenant (distribuidora) na plataforma;<br>
2. Monitorar a disponibilidade e o desempenho dos microsserviços da plataforma como um todo;<br>
3. Acompanhar o status das integrações com iFood, 99Food e Uber em nível de plataforma (chaves de API, limites de uso, indisponibilidades);<br>
4. Garantir o isolamento de dados entre tenants (segurança e privacidade).
</td>
</tr>
</tbody>
</table>

## Personas

### Persona 1 — Ricardo Almeida, o Empresário

* **Idade:** 42 anos
* **Ocupação:** Dono da "Adega do Ricardo", distribuidora de bebidas com uma loja física e delivery próprio, há 6 anos no bairro.
* **Perfil relacionado:** Administrador da Distribuidora
* **Objetivos:** Expandir as vendas usando o site e os aplicativos de entrega sem perder o controle do estoque da loja física; entender quais produtos realmente dão lucro.
* **Frustrações atuais:** Já perdeu vendas por vender no iFood um produto que já tinha acabado na loja; gasta domingo à noite tentando montar um relatório de vendas da semana cruzando três planilhas diferentes.
* **Cenário de uso:** Ricardo acessa o painel web do SuaAdega toda manhã para ver o estoque consolidado e o relatório de vendas do dia anterior, antes de decidir o que repor com o fornecedor.

### Persona 2 — Fernanda Souza, a Estoquista

* **Idade:** 29 anos
* **Ocupação:** Responsável pelo estoque da "Adega do Ricardo".
* **Perfil relacionado:** Operador de Estoque
* **Objetivos:** Conferir e registrar as entregas de fornecedores rapidamente; não deixar faltar os produtos mais vendidos.
* **Frustrações atuais:** Hoje precisa atualizar a planilha de estoque e, separadamente, avisar quem cuida do site, o que às vezes é esquecido.
* **Cenário de uso:** Fernanda usa o tablet da loja para dar entrada nos produtos recebidos do fornecedor e recebe um alerta quando a cerveja mais vendida da loja está perto de acabar.

### Persona 3 — Diego Martins, o Vendedor/Operador de PDV

* **Idade:** 23 anos
* **Ocupação:** Atendente de balcão e operador de caixa na "Adega do Ricardo", também auxilia clientes no totem de autoatendimento.
* **Perfil relacionado:** Vendedor / Operador de PDV
* **Objetivos:** Atender rápido nos horários de pico (sexta e sábado à noite); não errar preço ou disponibilidade na hora da venda.
* **Frustrações atuais:** Às vezes vende um produto no caixa que já tinha sido vendido pelo site minutos antes, gerando confusão com o cliente.
* **Cenário de uso:** Diego opera o PDV em modo totem/tablet durante o movimento intenso de sexta à noite, e o sistema já mostra o estoque atualizado considerando o que acabou de ser vendido pelo app.

### Persona 4 — Camila Rocha, a Cliente Final

* **Idade:** 31 anos
* **Ocupação:** Publicitária, mora perto da "Adega do Ricardo" e compra bebidas para eventos em casa.
* **Perfil relacionado:** Cliente Final
* **Objetivos:** Comprar de forma rápida, seja pelo site, pelo iFood ou passando na loja, com confiança de que o produto vai estar disponível.
* **Frustrações atuais:** Já teve pedido cancelado no aplicativo de entrega por falta de estoque, depois de já ter pago.
* **Cenário de uso:** Camila faz um pedido pelo iFood um sábado à tarde para uma reunião de última hora e recebe a confirmação de que o pedido foi aceito porque o estoque realmente estava disponível.

### Persona 5 — Wellington Santos, o Entregador

* **Idade:** 35 anos
* **Ocupação:** Entregador autônomo cadastrado na "Adega do Ricardo", usa moto própria.
* **Perfil relacionado:** Entregador da Loja
* **Objetivos:** Saber, ao logar no início do turno, se há pedidos da loja disponíveis para retirar e entregar, sem depender de ligação ou grupo de WhatsApp.
* **Frustrações atuais:** Hoje descobre que tem entrega porque alguém liga ou manda mensagem, o que atrasa a saída e gera confusão sobre quem já pegou qual pedido.
* **Cenário de uso:** Wellington faz login no sistema ao chegar para o turno, fica disponível, visualiza os pedidos da loja aguardando retirada e confirma quando pega e quando entrega cada um.

### Persona 6 — Patrícia Lima, a Administradora da Plataforma

* **Idade:** 34 anos
* **Ocupação:** Analista de operações da equipe do SuaAdega (a empresa que mantém a plataforma).
* **Perfil relacionado:** Administrador da Plataforma SuaAdega
* **Objetivos:** Garantir que todas as distribuidoras clientes (tenants) estejam com o sistema funcionando normalmente e que as integrações com iFood, 99Food e Uber estejam saudáveis.
* **Frustrações atuais (do problema que a plataforma resolve para o mercado):** Sem uma visão centralizada, é difícil saber rapidamente se um problema é de um tenant específico ou da plataforma como um todo.
* **Cenário de uso:** Patrícia acompanha um painel de monitoramento com o status dos microsserviços e das integrações externas, agindo rapidamente se algum tenant apresentar indisponibilidade.

## Histórias de Usuários

Com base na análise dos perfis e personas, foram identificadas as seguintes histórias de usuário:

| EU COMO... `PERSONA` | QUERO/PRECISO ... `FUNCIONALIDADE` | PARA ... `MOTIVO/VALOR` |
|---|---|---|
| Administrador da Distribuidora | cadastrar minha distribuidora e minhas lojas na plataforma | começar a operar no sistema de forma independente das demais distribuidoras (tenants) |
| Administrador da Distribuidora | visualizar um relatório consolidado de vendas por canal | entender qual canal (loja, site, PDV, totem, apps) traz mais resultado para o negócio |
| Administrador da Distribuidora | configurar a integração com iFood, 99Food e Uber | receber pedidos desses aplicativos diretamente no meu sistema de gestão |
| Operador de Estoque | registrar a entrada de produtos recebidos do fornecedor | manter o estoque sempre atualizado para todos os canais de venda |
| Operador de Estoque | ser avisado quando um produto atingir o estoque mínimo | repor a tempo e evitar ruptura de estoque |
| Vendedor/Operador de PDV | registrar uma venda no balcão com baixa automática de estoque | evitar vender um produto que já foi vendido em outro canal |
| Vendedor/Operador de PDV | visualizar os pedidos recebidos pelo site, totem e apps de entrega | preparar e separar os pedidos corretamente |
| Cliente Final | comprar bebidas pelo site, totem ou aplicativo de entrega | escolher o canal mais conveniente no momento da compra |
| Cliente Final | saber se um produto está realmente disponível antes de finalizar a compra | evitar ter meu pedido cancelado após o pagamento |
| Entregador da Loja | cadastrar meus dados pessoais, veículo e capacidade de carga | poder ser considerado apto a retirar pedidos compatíveis com meu veículo |
| Entregador da Loja | fazer login para ficar disponível e visualizar pedidos da loja para retirada | organizar minhas entregas sem depender de ligação ou mensagens informais |
| Administrador da Plataforma | monitorar a disponibilidade dos microsserviços e das integrações externas | agir rapidamente em caso de falhas, minimizando o impacto para os tenants |
