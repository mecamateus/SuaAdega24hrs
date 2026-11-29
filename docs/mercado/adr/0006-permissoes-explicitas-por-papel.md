# ADR-0006 — Permissões de execução explícitas por papel

**Status:** aceita · **Data:** 2026-11

## Contexto
Os testes de contrato da API mostraram que `registrar_pagamento` executava para um visitante anônimo (DEF-01). O Supabase concede EXECUTE em funções novas **diretamente** a `anon` e `authenticated`, e `revoke … from public` não remove essas concessões.

## Decisão
- Toda função sensível tem **revogação explícita por papel** (`from anon, authenticated`) e concessão explícita a quem pode (`to service_role` ou `to authenticated`). Aplicado na migração `000009`.
- O banco de teste imita os privilégios padrão do Supabase, para que esse tipo de falha apareça no CI.
- Funções usadas pelas políticas de RLS (`pode_na_loja`, `eh_matriz`, `eh_membro`) continuam executáveis, porque toda consulta as chama. Elas só respondem verdadeiro ou falso.

## Consequências
- ✅ Pagamento e rotinas agendadas só pelo servidor (testes CT-08, CT-09 e CT-28).
- ✅ Nova regra para migrações futuras: **toda `create function` vem acompanhada de `revoke` e `grant` explícitos**.
