-- Preço, cupom, confirmação e renovação.
begin;
select plan(64);
update privado.relogio set fixado_em = '2026-12-01 12:00-03';
delete from privado.tentativas;
insert into auth.users (id, phone) values
  ('d0000000-0000-4000-8000-0000000000aa', '5500999991001'),
  ('c0000000-0000-4000-8000-0000000000aa', '5500999991002');
insert into donos (usuario_id) values ('d0000000-0000-4000-8000-0000000000aa');
insert into parceiros (usuario_id, nome, whatsapp, cupom, desconto_pct, bonus_pct) values
  ('c0000000-0000-4000-8000-0000000000aa', 'Teste Vinte', '00988880001', 'TESTE20', 10, 20),
  (null, 'Teste Quinze', '00988880002', 'TESTE15', 10, 15),
  (null, 'Teste Zero', '00988880003', 'TESTE0', 0, 10);
insert into parceiros (nome, whatsapp, cupom, desconto_pct, bonus_pct, cupom_ativo) values
  ('Teste Pausado', '00988880004', 'PAUSADO', 50, 10, false);
create temp table r (nome text, v jsonb);
grant all on r to public;

set local role anon;
select is(count(*)::integer, 6, 'seis TVs de teste') from generate_series(1, 6) i
  where public.abrir_app('FE:00:00:00:01:0' || i, '123456') ->> 'ok' = 'true';

-- As contas, com os números das telas
insert into r select 'anual', public.calcular_compra('FE:00:00:00:01:01', '123456', 'anual', 'teste20');
select is(v ->> 'desconto_centavos', '699', 'Anual com 10%: desconto de R$ 6,99') from r;
select is(v ->> 'total_centavos', '6291', 'total de R$ 62,91') from r;
select is((v ->> 'valido_ate')::timestamptz, '2027-12-01 12:00-03'::timestamptz, 'válido por um ano') from r;
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'mensal', 'TESTE20') ->> 'total_centavos', '891', 'Mensal com 10%: R$ 8,91');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'vitalicio', 'TESTE20') ->> 'total_centavos', '8991', 'Vitalício com 10%: R$ 89,91');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'anual') ->> 'total_centavos', '6990', 'sem cupom, preço cheio');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'anual', '  ') ->> 'total_centavos', '6990', 'campo de cupom vazio é sem cupom');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'vitalicio') ->> 'valido_ate', null, 'Vitalício não tem data de fim');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'anual', 'NAOEXISTE') ->> 'erro', 'cupom_invalido', 'cupom que não existe');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'anual', 'PAUSADO') ->> 'erro', 'cupom_invalido', 'cupom pausado não vale');
select is(public.ver_cupom('PAUSADO') ->> 'erro', 'cupom_invalido', 'nem no link de divulgação');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'semanal') ->> 'erro', 'plano_indisponivel', 'plano que não existe');
select is(public.calcular_compra('FE:00:00:00:01:01', '000000', 'anual') ->> 'erro', 'codigo_ou_chave', 'preço só com a chave da TV');

-- Criar o pedido
select is(public.criar_pedido('FE:00:00:00:01:01', '123456', 'anual', 'A', 'a@example.com', '00988887777') ->> 'erro', 'nome_invalido', 'nome curto demais');
select is(public.criar_pedido('FE:00:00:00:01:01', '123456', 'anual', 'Ana B.', 'sem-arroba', '00988887777') ->> 'erro', 'email_invalido', 'e-mail inválido');
select is(public.criar_pedido('FE:00:00:00:01:01', '123456', 'anual', 'Ana B.', 'a@example.com', '123') ->> 'erro', 'whatsapp_invalido', 'WhatsApp inválido');
delete from r;
insert into r select 'p1', public.criar_pedido('FE:00:00:00:01:01', '123456', 'anual', 'Ana B.', 'A@example.com', '+55 (00) 98888-7777', 'TESTE20');
select is(v ->> 'total_centavos', '6291', 'o pedido sai por R$ 62,91') from r;
select is(v ->> 'situacao', 'aguardando', 'e espera o pagamento') from r;
select is(public.criar_pedido('FE:00:00:00:01:01', '123456', 'anual', 'Ana B.', 'a@example.com', '00988887777', 'TESTE20') ->> 'numero', v ->> 'numero',
  'tocar duas vezes em Pagar devolve o mesmo pedido') from r;
select is(public.ver_pedido('FE:00:00:00:01:02', '123456', (v ->> 'numero')::bigint) ->> 'erro', 'pedido_nao_encontrado',
  'outra TV não vê este pedido') from r;
select is(public.avisar_pagamento('FE:00:00:00:01:02', '123456', (v ->> 'numero')::bigint) ->> 'erro', 'pedido_nao_encontrado',
  'nem avisa pagamento por ele') from r;

-- Mudar preço e porcentagem depois não mexe no pedido
reset role;
select is((select cliente_whatsapp from pedidos where numero = (select (v ->> 'numero')::bigint from r)), '00988887777', 'WhatsApp guardado só com números');
update planos set preco_centavos = 8000 where codigo = 'anual';
update parceiros set desconto_pct = 50, bonus_pct = 50 where cupom = 'TESTE20';
select is((select total_centavos || '/' || bonus_centavos from pedidos where numero = (select (v ->> 'numero')::bigint from r)), '6291/1258',
  'preço e porcentagem novos não alteram pedido feito');
select throws_ok($$ update pedidos set preco_centavos = 100 where numero = (select (v ->> 'numero')::bigint from r) $$, 'P0001', null,
  'o banco recusa mexer no valor de um pedido');
select throws_ok($$ update pedidos set total_centavos = 100 where numero = (select (v ->> 'numero')::bigint from r) $$, '428C9', null,
  'o total é calculado pelo banco, ninguém digita');
update planos set preco_centavos = 6990 where codigo = 'anual';
update parceiros set desconto_pct = 10, bonus_pct = 20 where cupom = 'TESTE20';

-- Avisar e confirmar
set local role anon;
select is(public.avisar_pagamento('FE:00:00:00:01:01', '123456', (v ->> 'numero')::bigint) ->> 'situacao', 'aguardando', 'avisar não libera nada') from r;
select is(public.situacao_tv('FE:00:00:00:01:01', '123456') ->> 'situacao', 'novo', 'a TV continua bloqueada até o dono confirmar');
select is(public.criar_pedido('FE:00:00:00:01:01', '123456', 'mensal', 'Ana B.', 'a@example.com', '00988887777') ->> 'erro', 'pedido_em_conferencia',
  'depois de avisar, não dá para trocar de pedido');
select throws_ok($$ select public.confirmar_pedido((v ->> 'numero')::bigint) from r $$, '42501', null, 'visitante não confirma pedido');

set local role authenticated;
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-0000000000aa"}';
select throws_ok($$ select public.confirmar_pedido((v ->> 'numero')::bigint) from r $$, '42501', 'Só o dono pode fazer isso.', 'parceiro não confirma o próprio bônus');
select throws_ok($$ select public.liberar_aparelho('FE:00:00:00:01:01', 'vitalicio') $$, '42501', 'Só o dono pode fazer isso.', 'nem libera TV');
select throws_ok($$ select public.cancelar_pedido((v ->> 'numero')::bigint) from r $$, '42501', 'Só o dono pode fazer isso.', 'nem cancela pedido');

set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-0000000000aa"}';
insert into r select 'c1', public.confirmar_pedido((v ->> 'numero')::bigint) from r where nome = 'p1';
select is(v ->> 'bonus_centavos', '1258', 'bônus de 20% sobre R$ 62,91: R$ 12,58') from r where nome = 'c1';
select is(v ->> 'ja_estava_confirmado', 'false', 'primeira confirmação') from r where nome = 'c1';
insert into r select 'c2', public.confirmar_pedido((v ->> 'numero')::bigint) from r where nome = 'p1';
select is(v ->> 'ja_estava_confirmado', 'true', 'o segundo clique avisa que já estava') from r where nome = 'c2';
select is((select v ->> 'valido_ate' from r where nome = 'c2'), (select v ->> 'valido_ate' from r where nome = 'c1'), 'e não soma outro ano');
select throws_ok($$ select public.cancelar_pedido((v ->> 'numero')::bigint) from r where nome = 'p1' $$, 'P0001', null, 'confirmado não se cancela');
select throws_ok($$ select public.confirmar_pedido(-1) $$, 'P0002', null, 'pedido que não existe');

reset role;
select is((select count(*) from assinaturas s join aparelhos a on a.id = s.aparelho_id where a.codigo = 'FE:00:00:00:01:01')::integer, 1, 'um período só');
select is((select sum(d.bonus_centavos) from pedidos d join parceiros c on c.id = d.parceiro_id where c.cupom = 'TESTE20' and d.situacao = 'confirmado')::integer,
  1258, 'um bônus só');
select throws_ok($$ insert into assinaturas (aparelho_id, plano, pedido_numero, inicio, fim)
  select aparelho_id, plano, pedido_numero, inicio, fim from assinaturas where pedido_numero = (select (v ->> 'numero')::bigint from r where nome = 'p1') $$,
  '23505', null, 'o banco recusa dois períodos para o mesmo pedido');

-- Cupom só na primeira compra
set local role anon;
select is(public.situacao_tv('FE:00:00:00:01:01', '123456') #>> '{assinatura,situacao}', 'ativa', 'restaurar plano: ativo');
select is(public.calcular_compra('FE:00:00:00:01:01', '123456', 'anual', 'TESTE15') ->> 'erro', 'cupom_so_na_primeira_compra', 'na segunda compra o cupom não vale');
select is(public.criar_pedido('FE:00:00:00:01:01', '123456', 'anual', 'Ana B.', 'a@example.com', '00988887777', 'TESTE20') ->> 'erro',
  'cupom_so_na_primeira_compra', 'nem na hora de fechar o pedido');
reset role;
select throws_ok($$ insert into pedidos (aparelho_id, plano, renovacao, preco_centavos, parceiro_id, cupom, desconto_pct, bonus_pct,
    cliente_nome, cliente_email, cliente_whatsapp, criado_em)
  select a.id, 'mensal', true, 990, c.id, c.cupom, 10, 20, 'Ana B.', 'a@example.com', '00988887777', now()
  from aparelhos a, parceiros c where a.codigo = 'FE:00:00:00:01:01' and c.cupom = 'TESTE20' $$, 'P0001', null, 'e o banco recusa por baixo');

-- Renovar antes de vencer
update privado.relogio set fixado_em = '2027-11-20 08:00-03';
set local role anon;
insert into r select 'p2', public.criar_pedido('FE:00:00:00:01:01', '123456', 'mensal', 'Ana B.', 'a@example.com', '00988887777');
set local role authenticated;
insert into r select 'c3', public.confirmar_pedido((v ->> 'numero')::bigint) from r where nome = 'p2';
select is((v ->> 'valido_ate')::timestamptz, '2028-01-01 12:00-03'::timestamptz, 'quem renova antes de vencer não perde dias') from r where nome = 'c3';
reset role;
select is((select renovacao from pedidos where numero = (select (v ->> 'numero')::bigint from r where nome = 'p2')), true, 'o pedido sai marcado como renovação');

-- Vencer e renovar depois
update privado.relogio set fixado_em = '2028-02-10 08:00-03';
set local role anon;
select is(public.situacao_tv('FE:00:00:00:01:01', '123456') #>> '{assinatura,situacao}', 'vencida', 'restaurar plano: vencido');
select is((public.calcular_compra('FE:00:00:00:01:01', '123456', 'mensal') ->> 'valido_ate')::timestamptz, '2028-03-10 08:00-03'::timestamptz,
  'depois de vencer, conta a partir de hoje');

-- Trocar de ideia, prazo de 24 horas e recusa
reset role;
update privado.relogio set fixado_em = '2026-12-01 12:00-03';
set local role anon;
insert into r select 'troca1', public.criar_pedido('FE:00:00:00:01:02', '123456', 'mensal', 'Bia C.', 'b@example.com', '00988886666');
insert into r select 'troca2', public.criar_pedido('FE:00:00:00:01:02', '123456', 'anual', 'Bia C.', 'b@example.com', '00988886666');
select is(public.ver_pedido('FE:00:00:00:01:02', '123456', (v ->> 'numero')::bigint) ->> 'situacao', 'cancelado', 'escolher outro plano cancela o pedido anterior')
  from r where nome = 'troca1';
reset role;
select throws_ok($$ insert into pedidos (aparelho_id, plano, renovacao, preco_centavos, cliente_nome, cliente_email, cliente_whatsapp, criado_em)
  select id, 'mensal', false, 990, 'Bia C.', 'b@example.com', '00988886666', now() from aparelhos where codigo = 'FE:00:00:00:01:02' $$,
  '23505', null, 'uma TV tem um pedido aberto por vez');
update privado.relogio set fixado_em = '2026-12-02 12:00-03';
set local role anon;
select is(public.ver_pedido('FE:00:00:00:01:02', '123456') ->> 'situacao', 'cancelado', 'sem aviso, o pedido cai depois de 24 horas');
select is(public.avisar_pagamento('FE:00:00:00:01:02', '123456', (v ->> 'numero')::bigint) ->> 'situacao', 'aguardando', 'mas volta se o cliente avisar que pagou')
  from r where nome = 'troca2';
set local role authenticated;
select lives_ok($$ select public.cancelar_pedido((v ->> 'numero')::bigint) from r where nome = 'troca2' $$, 'o dono recusa');
select throws_ok($$ select public.confirmar_pedido((v ->> 'numero')::bigint) from r where nome = 'troca2' $$, 'P0001', 'Este pedido foi cancelado.',
  'recusado não se confirma');

-- Bônus com meio centavo e cupom sem desconto
set local role anon;
insert into r select 'p3', public.criar_pedido('FE:00:00:00:01:03', '123456', 'anual', 'Caio D.', 'c@example.com', '00988885555', 'TESTE15');
insert into r select 'p4', public.criar_pedido('FE:00:00:00:01:04', '123456', 'anual', 'Davi E.', 'd@example.com', '00988884444', 'TESTE0');
set local role authenticated;
select is(public.confirmar_pedido((v ->> 'numero')::bigint) ->> 'bonus_centavos', '944', '15% de R$ 62,91 (9,4365) dá R$ 9,44') from r where nome = 'p3';
select is(public.confirmar_pedido((v ->> 'numero')::bigint) ->> 'bonus_centavos', '699', 'cupom sem desconto: 10% de R$ 69,90 dá R$ 6,99') from r where nome = 'p4';

-- Vitalício e liberação pelo dono
select is(public.liberar_aparelho('FE:00:00:00:01:05', 'mensal'), '2027-01-02 12:00-03'::timestamptz, 'o dono libera uma TV sem pagamento');
select throws_ok($$ select public.liberar_aparelho('FE:00:00:00:01:05', 'mensal') $$, 'P0001', 'Esta TV já está ativa.', 'o clique repetido não soma outro mês');
set local role anon;
select is(public.calcular_compra('FE:00:00:00:01:05', '123456', 'anual', 'TESTE20') ->> 'total_centavos', '6291', 'liberação não gasta a primeira compra');
set local role authenticated;
select is(public.liberar_aparelho('FE:00:00:00:01:06', 'vitalicio'), null, 'liberação vitalícia não tem fim');
set local role anon;
select is(public.criar_pedido('FE:00:00:00:01:06', '123456', 'mensal', 'Eva F.', 'e@example.com', '00988883333') ->> 'erro', 'ja_vitalicio',
  'TV vitalícia não compra outro plano');

-- Adivinhar cupom
select is((select count(*) from generate_series(1, 40) i where public.ver_cupom('CHUTE' || i) ->> 'erro' = 'muitas_tentativas')::integer > 0, true,
  'quem chuta cupons para de receber resposta');

select * from finish();
rollback;
