-- Quem enxerga o quê: visitante, parceiro, dono e alguém logado sem papel.
begin;
select plan(39);
update privado.relogio set fixado_em = '2026-12-01 12:00-03';
delete from privado.tentativas;
insert into auth.users (id, phone) values
  ('d0000000-0000-4000-8000-0000000000cc', '5500999993001'),
  ('c0000000-0000-4000-8000-0000000000cc', '5500999993002'),
  ('c0000000-0000-4000-8000-0000000000cd', '5500999993003'),
  ('e0000000-0000-4000-8000-0000000000cc', '5500999993004');
insert into donos (usuario_id) values ('d0000000-0000-4000-8000-0000000000cc');
insert into parceiros (id, usuario_id, nome, whatsapp, cupom, desconto_pct, bonus_pct, pix_tipo, pix_chave) values
  ('a0000000-0000-4000-8000-0000000000c1', 'c0000000-0000-4000-8000-0000000000cc', 'Acesso Um', '00966660001', 'ACESSO1', 10, 20, 'email', 'um@example.com'),
  ('a0000000-0000-4000-8000-0000000000c2', 'c0000000-0000-4000-8000-0000000000cd', 'Acesso Dois', '00966660002', 'ACESSO2', 10, 20, 'email', 'dois@example.com');
create temp table r (nome text, v jsonb);
grant all on r to public;

set local role anon;
select is(count(*)::integer, 2, 'duas TVs') from generate_series(1, 2) i where public.abrir_app('FE:00:00:00:03:0' || i, '123456') ->> 'ok' = 'true';
insert into r select 'v' || i, public.criar_pedido('FE:00:00:00:03:0' || i, '123456', 'anual', 'Cliente Secreto', 'secreto@example.com', '00955554444', 'ACESSO' || i)
  from generate_series(1, 2) i;
select is(public.salvar_lista('FE:00:00:00:03:01', '123456', 'senha', 'AAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB.Q0lGUkE', 1) ->> 'ok', 'true', 'com uma lista');

-- Visitante
select throws_ok('select 1 from ' || t, '42501', null, 'visitante não lê ' || t) from unnest(array[
  'aparelhos', 'listas', 'pedidos', 'parceiros', 'saques', 'planos', 'ajustes', 'interessados', 'convites', 'donos', 'assinaturas',
  'painel_pedidos', 'painel_aparelhos']) t;
select throws_ok($$ select privado.eh_dono() $$, '42501', null, 'nem alcança as peças internas');
select throws_ok($$ select public.painel_resumo() $$, '42501', null, 'nem o painel');

-- Parceiro
reset role;
update privado.relogio set fixado_em = '2026-12-01 12:05-03';
set local role authenticated;
set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-0000000000cc"}';
select is((select count(*) from r where public.confirmar_pedido((v ->> 'numero')::bigint) is not null)::integer, 2, 'o dono confirma as duas vendas');
select is(public.quem_sou(), 'dono', 'quem sou: dono');

set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-0000000000cc"}';
select is(public.quem_sou(), 'parceiro', 'quem sou: parceiro');
select results_eq($$ select cupom from parceiros $$, $$ values ('ACESSO1') $$, 'parceiro lê só o próprio cadastro');
select results_eq($$ select numero, tv from minhas_vendas() $$, $$ select (v ->> 'numero')::bigint, 'FE:00:••:••:03:01' from r where nome = 'v1' $$,
  'e só as próprias vendas, com o código da TV mascarado');
select is((select string_agg(to_jsonb(m)::text, '') from minhas_vendas() m) ~ 'Secreto|secreto|5555|00:00:03', false, 'sem nome, e-mail, WhatsApp nem código inteiro');
select is_empty($$ select 1 from pedidos union all select 1 from aparelhos union all select 1 from assinaturas
  union all select 1 from planos union all select 1 from ajustes union all select 1 from interessados
  union all select 1 from painel_pedidos union all select 1 from painel_aparelhos $$,
  'pedidos, aparelhos, ajustes e interessados: nenhuma linha');
select throws_ok($$ select dados_cifrados from listas $$, '42501', null, 'parceiro não lê a lista do cliente');
select throws_ok($$ select public.painel_resumo() $$, '42501', 'Só o dono pode fazer isso.', 'nem a visão geral');
select throws_ok($$ select * from public.painel_parceiros() $$, '42501', 'Só o dono pode fazer isso.', 'nem a lista de parceiros');
select throws_ok($$ select public.cadastrar_parceiro('Intruso', '00911112222', 'INTRUSO') $$, '42501', 'Só o dono pode fazer isso.', 'nem cadastra parceiro');
select throws_ok($$ select public.criar_convite('a0000000-0000-4000-8000-0000000000c2') $$, '42501', 'Só o dono pode fazer isso.', 'nem gera convite de outro');
update parceiros set bonus_pct = 90;
update planos set preco_centavos = 100;
select throws_ok($$ insert into donos (usuario_id) values ('c0000000-0000-4000-8000-0000000000cc') $$, '42501', null, 'nem vira dono');
reset role;
select is((select bonus_pct from parceiros where cupom = 'ACESSO1')::integer, 20, 'tentar aumentar o próprio bônus não muda nada');
select is((select preco_centavos from planos where codigo = 'mensal'), 990, 'nem o preço dos planos');

-- Logado sem papel nenhum
set local role authenticated;
set local request.jwt.claims to '{"sub": "e0000000-0000-4000-8000-0000000000cc"}';
select is(public.quem_sou(), null, 'conta sem papel não é ninguém');
select is_empty($$ select 1 from pedidos union all select 1 from parceiros union all select 1 from saques union all select 1 from aparelhos $$, 'e não vê nada');
select throws_ok($$ select * from public.minhas_vendas() $$, '42501', 'Só um parceiro pode fazer isso.', 'nem tem vendas');

-- Dono
set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-0000000000cc"}';
select is((select count(*) from painel_pedidos where codigo like 'FE:00:00:00:03:%')::integer, 2, 'o dono vê todos os pedidos');
select throws_ok($$ select dados_cifrados from listas $$, '42501', null, 'mas não a lista do cliente');
select throws_ok($$ select chave_hash from aparelhos $$, '42501', null, 'nem a chave da TV');
update planos set preco_centavos = 1090 where codigo = 'mensal';
select is((select preco_centavos from planos where codigo = 'mensal'), 1090, 'o dono muda o preço');

select * from finish();
rollback;
