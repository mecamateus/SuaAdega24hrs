-- A entrega passou a ser responsabilidade de cada loja (sem módulo de entregador).
-- Remove o que sobrou do app do entregador da especificação original: tabela, coluna, funções e política.
-- O status 'em_rota' continua existindo: significa "saiu para entrega" pela própria loja.

drop policy if exists pedidos_entregador on pedidos;

drop function if exists aceitar_entrega(uuid);
drop function if exists concluir_entrega(uuid);
drop function if exists definir_disponibilidade(boolean);

alter table pedidos drop column if exists entregador_id;
drop table if exists entregadores;
drop type if exists tipo_veiculo;

-- O valor 'entregador' do enum papel_usuario não pode ser removido sem recriar o tipo; fica sem uso.
-- Garante que ninguém continue com esse papel.
update membros set papel = 'vendedor' where papel = 'entregador';
