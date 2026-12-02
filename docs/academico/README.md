# SuaAdega24hrs — Documentação do Projeto

Plataforma de vendas e gestão para redes de adegas 24 horas: matriz, filiais, loja online por filial, caixa (PDV), estoque, reposição, compras locais com nota fiscal, promoções e relatórios.

**Autor:** Mateus Garcia Afonso — Análise e Desenvolvimento de Sistemas, PUC Minas
**Repositório:** https://github.com/mecamateus/SuaAdega24hrs
**Demonstração:** https://suaadega24hrs-web.vercel.app/apresentacao (site) · https://suaadega24hrs-app.vercel.app (app do cliente)

> O projeto nasceu da especificação acadêmica **Sua Adega** (Etapa 1, preservada em [`docs/origem`](../origem)) e foi reescrito como produto funcional. Esta pasta segue a mesma estrutura de documentação usada nos projetos do curso, agora descrevendo o sistema **como foi construído**.

## Sumário

1. [Documento de Contexto](01-Documento-de-Contexto.md): introdução, problema, objetivos, justificativa e público-alvo
2. [Especificação do Projeto](02-Especificacao-do-Projeto.md): cenário, personas, histórias de usuário, requisitos e casos de uso
3. [Modelagem de Dados](03-Modelagem-de-Dados.md): diagrama entidade-relacionamento e dicionário de dados
4. [Arquitetura da Solução](04-Arquitetura-da-Solucao.md): diagramas C4, tecnologias, segurança e implantação
5. [Projeto de Interface](05-Projeto-de-Interface.md): mapa de telas e fluxos principais
6. [Plano e Registro de Testes](06-Plano-e-Registro-de-Testes.md): estratégia, casos de teste, resultados e defeitos encontrados
7. [Metodologia e Gestão](07-Metodologia-e-Gestao.md): processo, versionamento, integração contínua e ferramentas
8. [Referências](08-Referencias.md)
9. [Roteiro de Apresentação](09-Roteiro-de-Apresentacao.md): demonstração em 10 minutos e perguntas prováveis da banca

## Modelo de dados NoSQL (documental)

Seleção, modelagem, implementação e evidências do modelo de documentos (JSONB) usado na ficha técnica dos produtos e no log de eventos dos pedidos: [`docs/nosql`](../nosql).

## Documentação de mercado (complementar)

Artefatos que equipes de engenharia usam no dia a dia, em [`docs/mercado`](../mercado):

- **ADRs** (Architecture Decision Records): uma página por decisão importante, com contexto, decisão e consequências
- **Runbook**: como subir, publicar, recuperar e diagnosticar o sistema
- **Política de segurança**: modelo de ameaças resumido e checklist antes de produção
- **OpenAPI** ([`docs/api/openapi.json`](../api/openapi.json)): contrato da API, visualizável no Swagger em `/api-docs/index.html`
