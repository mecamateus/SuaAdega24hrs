# ADR-0002 — Supabase como back-end

**Status:** aceita · **Data:** 2026-11

## Contexto
Era preciso ter banco relacional, autenticação, armazenamento de arquivos (fotos e notas fiscais), tempo real e tarefas agendadas, com custo próximo de zero na demonstração e servidores no Brasil.

## Decisão
Usar o **Supabase** (região São Paulo): Postgres, Auth, Storage, Realtime e pg_cron num só serviço, acessado pelo `supabase-js`.

## Consequências
- ✅ Tudo é Postgres padrão: as migrações rodam em qualquer Postgres 16, inclusive no CI e num servidor da própria empresa.
- ✅ RLS nativa e API REST (PostgREST) gerada a partir do esquema, documentada em OpenAPI.
- ⚠️ Comportamentos específicos da plataforma precisam ser conhecidos. Exemplo: os privilégios padrão das funções (ver ADR-0006).
- ⚠️ No plano gratuito o projeto pausa após inatividade. Antes de apresentar, acessar o sistema para "acordar" o banco.
