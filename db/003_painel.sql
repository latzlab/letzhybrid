-- Acompanhamento e controle pela equipe.
alter table atletas
  add column if not exists etapa_atual smallint check (etapa_atual between 0 and 8), -- 0 é a abertura
  add column if not exists visto_em timestamptz,          -- última vez que o atleta esteve com o cadastro aberto
  add column if not exists pausado_em timestamptz,        -- pausado: o atleta não abre nem altera
  add column if not exists revisado_em timestamptz,
  add column if not exists editado_equipe_em timestamptz; -- separado de atualizado_em, que é do atleta
