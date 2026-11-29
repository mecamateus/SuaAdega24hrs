# ADR-0005 — Modo apresentação com login por perfil

**Status:** aceita apenas para demonstração · **Data:** 2026-11

## Contexto
O sistema é apresentado a bancas e empresas, que precisam ver todos os perfis (cliente, filial, matriz) em poucos minutos, sem criar contas nem digitar senhas.

## Decisão
Com `DEMO_APRESENTACAO=1`, a tela `/login` oferece cartões de perfil. O servidor cria ou reutiliza o usuário de exemplo com a service role e abre a sessão por link mágico verificado no próprio servidor. O botão "Recriar dados de exemplo" chama `demo_reiniciar()`, que só a service role executa.

## Consequências
- ✅ Demonstração completa em um clique.
- ⚠️ **Inaceitável em produção.** O checklist de [segurança](../seguranca.md) exige desligar a variável e voltar ao login com senha ou link mágico por e-mail.
