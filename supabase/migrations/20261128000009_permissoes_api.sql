-- Correção de segurança encontrada pelos testes de API (tests/api) e reproduzida em tests/db.
--
-- O Supabase concede EXECUTE em toda função nova do schema public DIRETAMENTE para anon e authenticated
-- (default privileges). Um "revoke ... from public" não remove essas concessões diretas. Resultado: rotinas
-- que deveriam ser só do servidor (confirmar pagamento, expirar Pix, encerrar promoções) estavam chamáveis
-- pela API pública. Aqui fechamos explicitamente, papel por papel.

-- 1) Só o servidor (service_role): pagamento e rotinas agendadas
revoke execute on function registrar_pagamento(uuid, text, text, boolean) from anon, authenticated;
revoke execute on function expirar_pagamentos() from anon, authenticated;
revoke execute on function encerrar_promocoes_vencidas() from anon, authenticated;
revoke execute on function devolver_promocoes(uuid) from anon, authenticated;

-- 2) Só a equipe logada: operações de gestão nunca pelo visitante anônimo
revoke execute on function cancelar_pedido(uuid, text), movimentar_estoque(uuid, uuid, tipo_movimentacao, int, text),
  solicitar_estoque(uuid, jsonb, text), enviar_solicitacao(uuid, jsonb, text), recusar_solicitacao(uuid, text),
  receber_solicitacao(uuid), registrar_compra(uuid, jsonb, jsonb), incluir_produto_na_rede(uuid),
  criar_promocao(uuid, uuid, numeric, int, timestamptz, timestamptz), encerrar_promocao(uuid),
  aceitar_entrega(uuid), concluir_entrega(uuid), definir_disponibilidade(boolean)
  from anon;

-- 3) Funções de demonstração (supabase/demo.sql), se existirem neste banco
do $$
declare f text;
begin
  foreach f in array array['demo_reiniciar()'] loop
    if to_regprocedure(f) is not null then
      execute format('revoke execute on function %s from public, anon, authenticated', f);
    end if;
  end loop;
end $$;

-- Observação: pode_na_loja, eh_matriz e eh_membro continuam executáveis pela API porque as políticas de
-- RLS as chamam em toda consulta (inclusive do visitante na vitrine). Elas só respondem true/false.
