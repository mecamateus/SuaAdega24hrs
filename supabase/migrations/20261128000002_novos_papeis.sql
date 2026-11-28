-- Novos valores de enum (arquivo separado: precisam estar gravados antes de serem usados)
-- Novos papéis (dono continua equivalente a admin_matriz)
alter type papel_usuario add value if not exists 'admin_matriz';
alter type papel_usuario add value if not exists 'admin_filial';
alter type forma_pagamento add value if not exists 'nupay';
