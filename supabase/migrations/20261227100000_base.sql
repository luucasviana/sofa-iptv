-- Base: esquema interno, extensão, relógio e contador de tentativas.

-- Nada nasce aberto. O Supabase libera tabela e função nova do esquema public para
-- anon, authenticated e service_role; aqui cada permissão é dada à mão.
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;
alter default privileges revoke execute on functions from public;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- "privado" fica fora da API do Supabase: guarda o que só o banco usa.
create schema privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

-- Relógio ------------------------------------------------------------------------

-- Os dados de demonstração são de 03/12/2026. Com uma data em fixado_em, o banco
-- inteiro passa a viver nela e os painéis mostram sempre os mesmos números.
-- Num banco de verdade a coluna fica vazia e vale a hora real.
create table privado.relogio (
  unico boolean primary key default true check (unico),
  fixado_em timestamptz
);
alter table privado.relogio enable row level security;
insert into privado.relogio default values;

create function privado.agora() returns timestamptz
language sql stable security definer set search_path = ''
as $$
  select coalesce((select r.fixado_em from privado.relogio r), now());
$$;

create function privado.dia(p_momento timestamptz) returns date
language sql immutable set search_path = ''
as $$
  select (p_momento at time zone 'America/Sao_Paulo')::date;
$$;

create function privado.hoje() returns date
language sql stable set search_path = ''
as $$
  select privado.dia(privado.agora());
$$;

-- Contador de tentativas -----------------------------------------------------------

-- Usa sempre a hora real, mesmo com o relógio fixado: é proteção, não regra de negócio.
create table privado.tentativas (
  acao text not null,
  quem text not null,
  desde timestamptz not null default now(),
  quantidade integer not null default 1,
  primary key (acao, quem)
);
create index tentativas_desde on privado.tentativas (desde);
alter table privado.tentativas enable row level security;

create function privado.quantas_tentativas(p_acao text, p_quem text, p_janela interval)
returns integer
language sql stable set search_path = ''
as $$
  select coalesce((
    select t.quantidade from privado.tentativas t
    where t.acao = p_acao and t.quem = p_quem and t.desde > now() - p_janela
  ), 0);
$$;

-- Soma uma tentativa e devolve o total na janela, que começa na primeira.
create function privado.contar_tentativa(p_acao text, p_quem text, p_janela interval)
returns integer
language plpgsql set search_path = ''
as $$
declare
  v_total integer;
begin
  -- Faxina aos poucos: o que passou de um dia não serve para nenhuma janela.
  delete from privado.tentativas t
  where (t.acao, t.quem) in (
    select v.acao, v.quem from privado.tentativas v
    where v.desde < now() - interval '1 day'
    limit 50 for update skip locked
  );

  insert into privado.tentativas as t (acao, quem) values (p_acao, p_quem)
  on conflict (acao, quem) do update set
    quantidade = case when t.desde > now() - p_janela then t.quantidade + 1 else 1 end,
    desde = case when t.desde > now() - p_janela then t.desde else now() end
  returning t.quantidade into v_total;
  return v_total;
end;
$$;

-- De onde veio o pedido, embaralhado para não guardar o endereço de ninguém às claras.
-- cf-connecting-ip é escrito pela borda do Supabase; o visitante não consegue inventar.
create function privado.origem() returns text
language sql stable set search_path = ''
as $$
  select encode(sha256(convert_to(coalesce(
    nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip',
    'sem-origem'
  ), 'UTF8')), 'hex');
$$;
