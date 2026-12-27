-- Tabelas. Dinheiro sempre em centavos inteiros; porcentagem em número inteiro.

create table public.planos (
  codigo text primary key check (codigo in ('mensal', 'anual', 'vitalicio')),
  nome text not null,
  -- Vazio = sem data de fim.
  duracao interval check (duracao > interval '0'),
  preco_centavos integer not null check (preco_centavos between 100 and 1000000),
  a_venda boolean not null default true,
  ordem smallint not null unique
);

insert into public.planos (codigo, nome, duracao, preco_centavos, ordem) values
  ('mensal', 'Mensal', interval '1 month', 990, 1),
  ('anual', 'Anual', interval '1 year', 6990, 2),
  ('vitalicio', 'Vitalício', null, 9990, 3);

-- Uma linha só, com o que o dono muda em Ajustes.
create table public.ajustes (
  unico boolean primary key default true check (unico),
  plano_destaque text not null default 'anual' references public.planos (codigo),
  teste_ligado boolean not null default true,
  teste_dias smallint not null default 7 check (teste_dias between 1 and 90),
  aviso_dias smallint not null default 2 check (aviso_dias between 0 and 90),
  desconto_padrao smallint not null default 10 check (desconto_padrao between 0 and 90),
  bonus_padrao smallint not null default 10 check (bonus_padrao between 0 and 90),
  whatsapp_suporte text check (whatsapp_suporte ~ '^\d{10,11}$'),
  email_recibos text check (email_recibos ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  pagina_assinatura text not null default 'sofaiptv.com.br/assinar',
  pix_chave text check (length(pix_chave) between 1 and 77),
  pix_nome text not null default 'SofáIPTV' check (length(pix_nome) between 1 and 25),
  -- A tela mostra a chave desligada: a confirmação automática ainda não existe.
  confirmacao_automatica boolean not null default false check (not confirmacao_automatica),
  cancelar_apos_horas smallint not null default 24 check (cancelar_apos_horas between 1 and 720)
);
insert into public.ajustes default values;

-- Quem administra. Só entra por SQL, feito por quem tem acesso ao projeto no Supabase.
create table public.donos (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);

create table public.aparelhos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^([0-9A-F]{2}:){5}[0-9A-F]{2}$'),
  chave_hash text not null,
  teste_inicio timestamptz,
  teste_fim timestamptz,
  ultimo_acesso timestamptz,
  criado_em timestamptz not null default now(),
  check ((teste_inicio is null) = (teste_fim is null)),
  check (teste_fim > teste_inicio)
);

-- A lista de IPTV do cliente. O servidor cifra antes de gravar; aqui só chega o texto
-- cifrado (AES-256-GCM) no formato iv.selo.texto, em base64url. O formato é conferido
-- para que um endereço ou uma senha em texto aberto nunca entre por engano.
create table public.listas (
  aparelho_id uuid primary key references public.aparelhos (id) on delete cascade,
  tipo text not null check (tipo in ('senha', 'link')),
  dados_cifrados text not null check (
    length(dados_cifrados) <= 8000
    and dados_cifrados ~ '^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$'
  ),
  chave_versao smallint not null check (chave_versao > 0),
  enviada_em timestamptz not null,
  -- Quando a TV conseguiu carregar esta lista. Volta a ficar vazio se a lista mudar.
  carregada_em timestamptz
);

create table public.parceiros (
  id uuid primary key default gen_random_uuid(),
  -- Vazio até o parceiro usar o convite.
  usuario_id uuid unique references auth.users (id) on delete set null,
  nome text not null check (length(nome) between 2 and 80),
  whatsapp text not null unique check (whatsapp ~ '^\d{10,11}$'),
  cupom text not null unique check (cupom ~ '^[A-Z0-9]{3,20}$'),
  desconto_pct smallint not null check (desconto_pct between 0 and 90),
  bonus_pct smallint not null check (bonus_pct between 0 and 90),
  cupom_ativo boolean not null default true,
  pix_tipo text,
  pix_chave text,
  criado_em timestamptz not null default now(),
  constraint parceiros_pix_valido check (
    (pix_tipo is null and pix_chave is null)
    or (pix_tipo is not null and pix_chave is not null and case pix_tipo
      when 'email' then length(pix_chave) <= 77 and pix_chave ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
      when 'cpf' then pix_chave ~ '^\d{11}$'
      when 'cnpj' then pix_chave ~ '^[0-9A-Z]{12}\d{2}$'
      when 'celular' then pix_chave ~ '^\+55\d{10,11}$'
      when 'aleatoria' then pix_chave ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      else false
    end)
  )
);

create table public.convites (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id) on delete cascade,
  -- O link inteiro só aparece uma vez, para o dono copiar. Aqui fica o resumo dele.
  codigo_hash text not null unique,
  criado_em timestamptz not null,
  expira_em timestamptz not null,
  usado_em timestamptz,
  check (expira_em > criado_em)
);
create unique index convites_um_aberto on public.convites (parceiro_id) where usado_em is null;

create table public.saques (
  id uuid primary key default gen_random_uuid(),
  parceiro_id uuid not null references public.parceiros (id),
  valor_centavos integer not null check (valor_centavos > 0),
  vendas integer not null check (vendas > 0),
  pix_tipo text not null,
  pix_chave text not null,
  situacao text not null default 'aguardando' check (situacao in ('aguardando', 'pago')),
  pedido_em timestamptz not null,
  pago_em timestamptz,
  pago_por uuid references auth.users (id) on delete set null,
  check ((situacao = 'pago') = (pago_em is not null)),
  unique (id, parceiro_id)
);
create unique index saques_um_aberto on public.saques (parceiro_id) where situacao = 'aguardando';
create index saques_parceiro on public.saques (parceiro_id, pedido_em desc);

create table public.pedidos (
  numero bigint generated by default as identity primary key,
  aparelho_id uuid not null references public.aparelhos (id),
  plano text not null references public.planos (codigo),
  renovacao boolean not null,

  -- Preço e porcentagens copiados na hora do pedido: mudar depois não mexe aqui.
  -- As contas são do banco, arredondando meio centavo para cima.
  preco_centavos integer not null check (preco_centavos > 0),
  parceiro_id uuid references public.parceiros (id),
  cupom text,
  desconto_pct smallint not null default 0 check (desconto_pct between 0 and 90),
  bonus_pct smallint not null default 0 check (bonus_pct between 0 and 90),
  desconto_centavos integer not null
    generated always as (round(preco_centavos * desconto_pct / 100.0)::integer) stored,
  total_centavos integer not null
    generated always as (preco_centavos - round(preco_centavos * desconto_pct / 100.0)::integer) stored,
  bonus_centavos integer not null
    generated always as (round(
      (preco_centavos - round(preco_centavos * desconto_pct / 100.0)) * bonus_pct / 100.0
    )::integer) stored,

  cliente_nome text not null check (length(cliente_nome) between 2 and 80),
  cliente_email text not null
    check (length(cliente_email) <= 254 and cliente_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  cliente_whatsapp text not null check (cliente_whatsapp ~ '^\d{10,11}$'),

  situacao text not null default 'aguardando'
    check (situacao in ('aguardando', 'confirmado', 'cancelado')),
  criado_em timestamptz not null,
  avisou_em timestamptz,
  confirmado_em timestamptz,
  confirmado_por uuid references auth.users (id) on delete set null,
  cancelado_em timestamptz,

  -- Venda no dia 1, saque no dia 10, no calendário de São Paulo.
  libera_em date
    generated always as ((confirmado_em at time zone 'America/Sao_Paulo')::date + 9) stored,
  -- Um pedido cabe em um saque só, e no saque do próprio parceiro.
  saque_id uuid,

  check ((cupom is null) = (parceiro_id is null)),
  check (cupom is not null or (desconto_pct = 0 and bonus_pct = 0)),
  check ((situacao = 'confirmado') = (confirmado_em is not null)),
  check ((situacao = 'cancelado') = (cancelado_em is not null)),
  check (saque_id is null or (situacao = 'confirmado' and parceiro_id is not null)),
  foreign key (saque_id, parceiro_id) references public.saques (id, parceiro_id)
);
create unique index pedidos_um_aberto on public.pedidos (aparelho_id) where situacao = 'aguardando';
create unique index pedidos_um_cupom_por_tv on public.pedidos (aparelho_id)
  where situacao = 'confirmado' and cupom is not null;
create index pedidos_aparelho on public.pedidos (aparelho_id, criado_em desc);
create index pedidos_parceiro on public.pedidos (parceiro_id, criado_em desc) where parceiro_id is not null;
create index pedidos_saque on public.pedidos (saque_id) where saque_id is not null;
create index pedidos_criado on public.pedidos (criado_em);
create index pedidos_confirmado on public.pedidos (confirmado_em) where situacao = 'confirmado';

-- Cada linha é um período em que a TV fica liberada: um por pedido confirmado, ou um
-- dado pelo dono em "Liberar aparelho" (sem pedido). Presa à TV, sem transferência.
create table public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  aparelho_id uuid not null references public.aparelhos (id),
  plano text not null references public.planos (codigo),
  -- Único: confirmar duas vezes o mesmo pedido não dá dois períodos.
  pedido_numero bigint unique references public.pedidos (numero),
  inicio timestamptz not null,
  fim timestamptz,
  liberada_por uuid references auth.users (id) on delete set null,
  check (fim > inicio),
  check ((plano = 'vitalicio') = (fim is null))
);
create index assinaturas_aparelho on public.assinaturas (aparelho_id, fim desc);

create table public.interessados (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(nome) between 2 and 80),
  whatsapp text not null unique check (whatsapp ~ '^\d{10,11}$'),
  divulga text not null
    check (divulga in ('vendo_listas', 'instalo_tvs', 'redes_sociais', 'loja', 'outro')),
  situacao text not null default 'novo'
    check (situacao in ('novo', 'em_conversa', 'virou_parceiro', 'descartado')),
  parceiro_id uuid references public.parceiros (id),
  criado_em timestamptz not null,
  -- "Virou parceiro" só existe com o cadastro feito.
  check ((situacao = 'virou_parceiro') = (parceiro_id is not null))
);

alter table public.planos enable row level security;
alter table public.ajustes enable row level security;
alter table public.donos enable row level security;
alter table public.aparelhos enable row level security;
alter table public.listas enable row level security;
alter table public.parceiros enable row level security;
alter table public.convites enable row level security;
alter table public.saques enable row level security;
alter table public.pedidos enable row level security;
alter table public.assinaturas enable row level security;
alter table public.interessados enable row level security;
