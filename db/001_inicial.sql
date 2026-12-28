-- Base de atletas do LETZ Hybrid Club. Banco próprio (letz_hybrid), separado dos outros projetos da LETZ LAB.

create table if not exists atletas (
  id uuid primary key default gen_random_uuid(),
  -- Convite: o link pessoal é calculado a partir do id e da versão. Subir a versão cancela o link antigo.
  nome_convite text not null,
  whatsapp_convite text,
  link_versao integer not null default 1,
  situacao text not null default 'convidado' check (situacao in ('convidado', 'preenchendo', 'enviado')),
  -- O que a pessoa está digitando, salvo a cada pausa. Vira coluna só no envio, depois de conferido.
  rascunho jsonb not null default '{}'::jsonb,

  nome text,
  apelido text,
  nascimento date,
  categoria text check (categoria in ('feminino', 'masculino')),
  email text,
  telefone text,
  instagram text,

  cep char(8),
  rua text,
  numero text,
  complemento text,
  bairro text,
  cidade text,
  uf char(2),
  emergencia_nome text,
  emergencia_telefone text,
  emergencia_relacao text,

  altura_cm smallint check (altura_cm between 120 and 230),
  peso_kg numeric(4, 1) check (peso_kg between 35 and 200),
  camiseta text,
  camiseta_corte text,
  short text,
  tenis smallint,

  bio_curta text,
  bio text,
  profissao text,
  esporte_origem text,
  hyrox_desde smallint,
  treinos_semana smallint,
  local_treino text,
  treinador text,
  tem_estrutura boolean,
  estrutura_nome text,
  estrutura_cidade text,
  titulos text,

  redes jsonb not null default '{}'::jsonb,
  links jsonb not null default '[]'::jsonb,
  autoriza_imagem boolean,

  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  enviado_em timestamptz
);

create table if not exists provas (
  id bigint generated always as identity primary key,
  atleta_id uuid not null references atletas (id) on delete cascade,
  situacao text not null check (situacao in ('realizada', 'prevista')),
  evento text not null,
  modalidade text,
  categoria text,
  data date,
  cidade text,
  parceiro text,
  tempo_segundos integer check (tempo_segundos > 0),
  posicao_geral integer check (posicao_geral > 0),
  posicao_idade integer check (posicao_idade > 0),
  resultado_link text
);
create index if not exists provas_atleta on provas (atleta_id, data desc);

-- Melhores tempos, estações e cargas. Uma linha por número informado.
create table if not exists recordes (
  atleta_id uuid not null references atletas (id) on delete cascade,
  chave text not null,
  segundos integer check (segundos > 0),
  quilos numeric(5, 1) check (quilos > 0),
  primary key (atleta_id, chave),
  check (num_nonnulls(segundos, quilos) = 1)
);

create table if not exists parceiros (
  id bigint generated always as identity primary key,
  atleta_id uuid not null references atletas (id) on delete cascade,
  marca text not null,
  segmento text,
  vigencia text,
  exclusivo text check (exclusivo in ('sim', 'nao', 'nao_sei'))
);
create index if not exists parceiros_atleta on parceiros (atleta_id);

create table if not exists arquivos (
  id uuid primary key default gen_random_uuid(),
  atleta_id uuid not null references atletas (id) on delete cascade,
  categoria text not null check (categoria in ('perfil', 'foto', 'video', 'outro')),
  nome text not null,
  tipo text not null,
  tamanho bigint not null check (tamanho > 0),
  chave text not null unique,
  situacao text not null default 'pendente' check (situacao in ('pendente', 'pronto')),
  criado_em timestamptz not null default now()
);
create index if not exists arquivos_atleta on arquivos (atleta_id, categoria);

-- Histórico: cada envio grava o texto exato que a pessoa leu e a resposta dela.
create table if not exists consentimentos (
  id bigint generated always as identity primary key,
  atleta_id uuid not null references atletas (id) on delete cascade,
  tipo text not null check (tipo in ('dados', 'imagem')),
  aceito boolean not null,
  versao text not null,
  texto text not null,
  criado_em timestamptz not null default now()
);
create index if not exists consentimentos_atleta on consentimentos (atleta_id, criado_em desc);

create table if not exists tentativas_painel (
  id bigint generated always as identity primary key,
  origem text not null,
  criado_em timestamptz not null default now()
);
create index if not exists tentativas_painel_origem on tentativas_painel (origem, criado_em desc);
