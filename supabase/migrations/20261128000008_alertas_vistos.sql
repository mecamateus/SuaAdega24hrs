-- Até onde cada usuário já viu os alertas de estoque (por painel: "matriz" ou "loja-<slug>").
-- Fica no usuário, não no navegador: entrar em outro computador não "desvê" nada.
create table alertas_vistos (
  user_id  uuid not null references auth.users(id) on delete cascade,
  escopo   text not null check (length(escopo) <= 60),
  visto_em timestamptz not null default now(),
  primary key (user_id, escopo)
);
alter table alertas_vistos enable row level security;
create policy alertas_vistos_proprio on alertas_vistos for all using (user_id = auth.uid()) with check (user_id = auth.uid());
