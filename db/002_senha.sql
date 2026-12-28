-- Senha criada pelo atleta. Guarda só o resumo (scrypt), nunca a senha.
alter table atletas add column if not exists senha_hash text;
