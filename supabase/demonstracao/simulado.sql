-- Só o que as migrations esperam encontrar pronto num projeto do Supabase: os papéis, o login e
-- as permissões que ele dá sozinho a tudo que nasce no esquema public. É usado pelos testes
-- (supabase/tests/rodar.mjs) e pela demonstração, que roda o banco no navegador.
-- Num projeto de verdade, nada disto é aplicado.

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(), phone text unique, email text, encrypted_password text
);
create function auth.uid() returns uuid language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid;
$$;

-- No Supabase, o usuário "postgres" não é superusuário. Este faz o papel dele.
create role migrador nologin bypassrls createrole;
grant anon, authenticated, service_role to migrador;
grant create on database postgres to migrador;
alter schema public owner to migrador;
grant usage on schema auth, extensions, public to migrador, anon, authenticated, service_role;
grant all on auth.users to migrador;
alter default privileges for role migrador in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role migrador in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role migrador in schema public
  grant all on functions to anon, authenticated, service_role;

set search_path = public, extensions;
set session authorization migrador;
