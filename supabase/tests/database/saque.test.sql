-- Bônus: quando libera, saque sem repetição e chave Pix.
begin;
select plan(37);
update privado.relogio set fixado_em = '2026-12-01 23:30-03';
delete from privado.tentativas;
insert into auth.users (id, phone) values
  ('d0000000-0000-4000-8000-0000000000bb', '5500999992001'),
  ('c0000000-0000-4000-8000-0000000000bb', '5500999992002'),
  ('c0000000-0000-4000-8000-0000000000bc', '5500999992003');
insert into donos (usuario_id) values ('d0000000-0000-4000-8000-0000000000bb');
insert into parceiros (usuario_id, nome, whatsapp, cupom, desconto_pct, bonus_pct) values
  ('c0000000-0000-4000-8000-0000000000bb', 'Saque Um', '00977770001', 'SAQUE1', 10, 20),
  ('c0000000-0000-4000-8000-0000000000bc', 'Saque Dois', '00977770002', 'SAQUE2', 10, 20);
create temp table r (nome text, v jsonb);
grant all on r to public;

-- Vendas nos dias 1 (23:30, já dia 2 em UTC), 2 e 5, e uma sem confirmar
set local role anon;
select is(count(*)::integer, 4, 'quatro TVs') from generate_series(1, 4) i where public.abrir_app('FE:00:00:00:02:0' || i, '123456') ->> 'ok' = 'true';
insert into r select 'v' || i, public.criar_pedido('FE:00:00:00:02:0' || i, '123456', 'anual', 'Ana B.', 'a@example.com', '00988887777', 'SAQUE1')
  from generate_series(1, 4) i;
set local role authenticated;
set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-0000000000bb"}';
select is(public.confirmar_pedido((v ->> 'numero')::bigint) ->> 'bonus_centavos', '1258', 'venda do dia 1, 23:30') from r where nome = 'v1';
reset role;
update privado.relogio set fixado_em = '2026-12-02 00:10-03';
set local role authenticated;
select is(public.confirmar_pedido((v ->> 'numero')::bigint) ->> 'bonus_centavos', '1258', 'venda do dia 2, 00:10') from r where nome = 'v2';
reset role;
update privado.relogio set fixado_em = '2026-12-05 10:00-03';
set local role authenticated;
select is(public.confirmar_pedido((v ->> 'numero')::bigint) ->> 'bonus_centavos', '1258', 'venda do dia 5') from r where nome = 'v3';

set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-0000000000bb"}';
select results_eq($$ select situacao, libera_em, bonus_centavos from minhas_vendas() order by numero $$,
  $$ values ('libera_em', '2026-12-10'::date, 1258), ('libera_em', '2026-12-11', 1258), ('libera_em', '2026-12-14', 1258), ('nao_pago', null, null) $$,
  'venda no dia 1 libera no dia 10, no fuso de São Paulo');
select throws_ok($$ select public.pedir_saque() $$, 'P0001', 'Cadastre a sua chave Pix antes de pedir o saque.', 'sem chave Pix não há saque');

-- Chave Pix
select throws_ok($$ select public.salvar_chave_pix('email', 'nao-e-email') $$, 'P0001', 'Confira a chave Pix.', 'e-mail inválido');
select throws_ok($$ select public.salvar_chave_pix('cpf', '123') $$, 'P0001', 'Confira a chave Pix.', 'CPF inválido');
select throws_ok($$ select public.salvar_chave_pix('banana', '123') $$, 'P0001', 'Confira a chave Pix.', 'tipo desconhecido');
select lives_ok($$ select public.salvar_chave_pix('celular', '(00) 97777-0001') $$, 'celular vale');
select is((select pix_chave from parceiros), '+5500977770001', 'no formato que o Pix pede');
select lives_ok($$ select public.salvar_chave_pix('email', 'Saque1@example.com ') $$, 'e-mail vale');

-- Antes do prazo
reset role;
update privado.relogio set fixado_em = '2026-12-09 23:59-03';
set local role authenticated;
select throws_ok($$ select public.pedir_saque() $$, 'P0001', 'Nenhum bônus disponível para saque ainda.', 'no dia 9 ainda não libera');

-- No dia 10 só a primeira venda
reset role;
update privado.relogio set fixado_em = '2026-12-10 00:00-03';
set local role authenticated;
select is(public.meu_resumo() ->> 'disponivel_centavos', '1258', 'no dia 10 libera a venda do dia 1, e só ela');
insert into r select 'saque', public.pedir_saque();
select is(v ->> 'valor_centavos', '1258', 'o saque leva todo o valor disponível') from r where nome = 'saque';
select is(v ->> 'vendas', '1', 'de uma venda') from r where nome = 'saque';
select is((select situacao from minhas_vendas() order by numero limit 1), 'aguardando_pagamento', 'a venda passa a aguardar pagamento');
select throws_ok($$ select public.pedir_saque() $$, 'P0001', 'Você já tem um saque esperando pagamento.', 'pedir de novo é recusado');

-- Outra venda libera com o saque aberto
reset role;
update privado.relogio set fixado_em = '2026-12-11 09:00-03';
select throws_ok($$ insert into saques (parceiro_id, valor_centavos, vendas, pix_tipo, pix_chave, pedido_em)
  select parceiro_id, 1258, 1, pix_tipo, pix_chave, now() from saques where id = (select (v ->> 'saque_id')::uuid from r where nome = 'saque') $$,
  '23505', null, 'o banco recusa dois saques abertos');
set local role authenticated;
select throws_ok($$ select public.pedir_saque() $$, 'P0001', 'Você já tem um saque esperando pagamento.', 'mesmo com venda nova liberada');

-- Pagar
select throws_ok($$ select public.marcar_saque_pago((v ->> 'saque_id')::uuid, 'saque1@example.com') from r where nome = 'saque' $$, '42501',
  'Só o dono pode fazer isso.', 'parceiro não marca o próprio saque como pago');
select lives_ok($$ select public.salvar_chave_pix('email', 'nova@example.com') $$, 'o parceiro troca a chave com o saque aberto');
set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-0000000000bb"}';
select throws_ok($$ select public.marcar_saque_pago((v ->> 'saque_id')::uuid, 'saque1@example.com') from r where nome = 'saque' $$, 'P0001', null,
  'o dono é avisado se copiou a chave antiga');
select is((select situacao || ' ' || pix_chave from saques where id = (select (v ->> 'saque_id')::uuid from r where nome = 'saque')), 'aguardando nova@example.com',
  'e vê a chave nova no saque');
select is(public.marcar_saque_pago((v ->> 'saque_id')::uuid, 'nova@example.com') ->> 'ja_estava_pago', 'false', 'pagamento efetuado') from r where nome = 'saque';
select is(public.marcar_saque_pago((v ->> 'saque_id')::uuid, 'nova@example.com') ->> 'ja_estava_pago', 'true', 'marcar de novo não muda nada') from r where nome = 'saque';
select throws_ok($$ update parceiros set pix_chave = 'dono@example.com' where cupom = 'SAQUE1' $$, '42501', null, 'o dono não troca a chave Pix do parceiro');
select throws_ok($$ select public.salvar_chave_pix('email', 'dono@example.com') $$, '42501', null, 'nem pela função do parceiro');

set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-0000000000bb"}';
select results_eq($$ select situacao from minhas_vendas() order by numero $$,
  $$ values ('recebido'), ('disponivel'), ('libera_em'), ('nao_pago') $$, 'a venda paga vira recebido e as outras seguem o prazo');
select is(public.meu_resumo() ->> 'recebido_centavos', '1258', 'recebido em 30 dias');
select is(public.meu_resumo() ->> 'a_receber_centavos', '2516', 'a receber: o que falta');
insert into r select 'saque2', public.pedir_saque();
select is(v ->> 'valor_centavos', '1258', 'o segundo saque leva só a venda nova, sem repetir a paga') from r where nome = 'saque2';

-- Outro parceiro
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-0000000000bc"}';
select lives_ok($$ select public.salvar_chave_pix('email', 'saque2@example.com') $$, 'o outro parceiro cadastra a dele');
select throws_ok($$ select public.pedir_saque() $$, 'P0001', 'Nenhum bônus disponível para saque ainda.', 'e não saca o bônus do primeiro');
reset role;
select throws_ok($$ update pedidos set saque_id = (select (v ->> 'saque_id')::uuid from r where nome = 'saque2'), parceiro_id = parceiro_id
  where numero = (select (v ->> 'numero')::bigint from r where nome = 'v4') $$, '23514', null, 'venda sem confirmar não entra em saque');
select is((select pix_chave from saques where id = (select (v ->> 'saque_id')::uuid from r where nome = 'saque')), 'nova@example.com', 'saque pago guarda a chave usada');
select is((select count(*) from pedidos where saque_id = (select (v ->> 'saque_id')::uuid from r where nome = 'saque'))::integer, 1, 'e a venda dele');

select * from finish();
rollback;
