-- Os números das telas de design/ saem do banco? Precisa do seed.sql.
begin;
select plan(47);

insert into auth.users (id, phone) values
  ('d0000000-0000-4000-8000-000000000001', '5500999990001'),
  ('c0000000-0000-4000-8000-000000000001', '5500999990002');
insert into public.donos (usuario_id) values ('d0000000-0000-4000-8000-000000000001');
update public.parceiros set usuario_id = 'c0000000-0000-4000-8000-000000000001' where cupom = 'ABC123';
create temp table r (nome text, v jsonb);
grant all on r to public;

-- Visão geral
set local role authenticated;
set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-000000000001"}';
insert into r select 'resumo', public.painel_resumo();

select is(v ->> 'inicio', '2026-11-04', 'o período começa em 04/11') from r;
select is(v ->> 'fim', '2026-12-03', 'e termina em 03/12') from r;
select is(v -> 'para_confirmar', '{"pedidos": 3, "total_centavos": 8271}', '3 pagamentos para confirmar, R$ 82,71') from r;
select is(v -> 'saques_para_pagar', '{"pedidos": 1, "total_centavos": 3234}', '1 saque para pagar, R$ 32,34') from r;
select is(v #>> '{vendas,faturamento_centavos}', '329856', 'faturamento de R$ 3.298,56') from r;
select is(v ->> 'variacao_pct', '19', '19% acima do mês anterior') from r;
select is(v #>> '{vendas,pagamentos}', '58', '58 pagamentos confirmados') from r;
select is(v #>> '{vendas,liquido_centavos}', '290457', 'depois dos bônus, R$ 2.904,57') from r;
select is(v #>> '{vendas,bonus_centavos}', '39399', 'R$ 393,99 de bônus') from r;
select is(v #>> '{vendas,novos}', '51', '51 novos') from r;
select is(v #>> '{vendas,renovaram}', '7', '7 renovaram') from r;
select is(v #>> '{vendas,com_cupom}', '40', '40 de 58 vendas com cupom') from r;
select is(v ->> 'conversao_pct', '27', '27% dos testes viram assinatura') from r;
select is(v -> 'aparelhos',
  '{"total": 648, "ativos": 412, "em_teste": 38, "vencem_em_7_dias": 17, "vencidos": 63, "teste_encerrado": 135}',
  'aparelhos por situação') from r;
select is(
  (select array_agg((d ->> 'vendas')::integer order by d ->> 'dia') from r, jsonb_array_elements(v -> 'por_dia') d),
  array[1, 2, 1, 3, 2, 1, 0, 2, 3, 2, 1, 2, 4, 2, 1, 3, 2, 2, 1, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 2],
  'vendas por dia, uma a uma');
select is(v -> 'por_plano', '[
  {"plano": "anual", "nome": "Anual", "vendas": 33, "total_centavos": 214593},
  {"plano": "vitalicio", "nome": "Vitalício", "vendas": 11, "total_centavos": 101898},
  {"plano": "mensal", "nome": "Mensal", "vendas": 14, "total_centavos": 13365}
]', 'vendas por plano') from r;

-- Pedidos e aparelhos
select results_eq(
  $$ select situacao, count(*)::integer from painel_pedidos where criado_em >= '2026-11-04 00:00-03' group by 1 order by 1 $$,
  $$ values ('aguardando', 3), ('cancelado', 9), ('confirmado', 58) $$, '58 confirmados, 9 cancelados, 3 para confirmar');
select results_eq(
  $$ select numero::integer, codigo, plano_nome, renovacao, cupom, total_centavos, bonus_centavos, right(cliente_whatsapp, 4)
     from painel_pedidos where situacao = 'confirmado' order by numero desc limit 8 $$,
  $$ values (1046, '0E:10:20:30:40:5D', 'Anual', false, 'ABC123', 6291, 1258, '4821'),
    (1043, 'BA:CB:DC:ED:FE:02', 'Mensal', false, null, 990, null, '5590'),
    (1041, 'CA:DB:EC:FD:0E:13', 'Vitalício', false, 'ABC123', 8991, 1798, '0263'),
    (1040, '0A:1B:2C:3D:4E:5F', 'Anual', false, 'BRUNA10', 6291, 629, '7718'),
    (1037, '1A:2B:3C:4D:5E:6F', 'Anual', false, 'ABC123', 6291, 1258, '6604'),
    (1036, 'DA:EB:FC:0D:1E:24', 'Vitalício', false, null, 9990, null, '2179'),
    (1035, '4A:5B:6C:7D:8E:90', 'Mensal', false, null, 990, null, '9035'),
    (1034, '8A:9B:AC:BD:CE:D0', 'Mensal', true, null, 990, null, '4408') $$,
  'a primeira página de pedidos confirmados');
select results_eq(
  $$ select numero::integer, cliente_nome, renovacao, total_centavos, bonus_centavos, avisou_em is not null, (valido_ate at time zone 'America/Sao_Paulo')::date
     from painel_pedidos where situacao = 'aguardando' order by numero $$,
  $$ values (1044, 'Marcos A.', false, 6291, 1258, true, '2027-12-03'::date),
    (1045, 'Joana L.', true, 990, null, false, '2027-01-06'),
    (1047, 'Paulo S.', false, 990, null, true, '2027-01-03') $$,
  'os três para confirmar, com a data que cada um daria');
select results_eq(
  $$ select codigo, situacao, dias_restantes, plano, (valido_ate at time zone 'America/Sao_Paulo')::date, cupom, pedido_aberto::integer
     from painel_aparelhos where codigo !~ '^C0:DE' and codigo ~ '^(0E|EA|9A|CA|FA|0A|3A|7A|2A|BA)' order by codigo $$,
  $$ values ('0A:1B:2C:3D:4E:5F', 'ativo', 364, 'anual', '2027-12-02'::date, 'BRUNA10', null::integer),
    ('0E:10:20:30:40:5D', 'ativo', 365, 'anual', '2027-12-03', 'ABC123', null),
    ('2A:3B:4C:5D:6E:7F', 'teste_encerrado', -11, null, '2026-11-22', null, null),
    ('3A:4B:5C:6D:7E:80', 'em_teste', 2, null, '2026-12-05', null, null),
    ('7A:8B:9C:AD:BE:C0', 'ativo', 6, 'mensal', '2026-12-09', 'ABC123', null),
    ('9A:AB:BC:CD:DE:E0', 'ativo', 3, 'mensal', '2026-12-06', null, 1045),
    ('BA:CB:DC:ED:FE:02', 'ativo', 31, 'mensal', '2027-01-03', null, null),
    ('CA:DB:EC:FD:0E:13', 'ativo', null, 'vitalicio', null, 'ABC123', null),
    ('EA:FB:0C:1D:2E:35', 'em_teste', 6, null, '2026-12-09', 'ABC123', 1044),
    ('FA:0B:1C:2D:3E:46', 'vencido', -5, 'mensal', '2026-11-28', 'DTV22', null) $$,
  'a tela de aparelhos');

-- Parceiros
select results_eq(
  $$ select nome, cupom, desconto_pct::integer, bonus_pct::integer, numeros ->> 'usaram', numeros ->> 'pagaram', numeros ->> 'ativos',
       numeros ->> 'vendas_centavos', numeros ->> 'bonus_centavos', numeros ->> 'a_receber_centavos', saque_aberto is not null
     from painel_parceiros() $$,
  $$ values ('Carlos M.', 'ABC123', 10, 20, '25', '21', '21', '129411', '25878', '7548', true),
    ('Bruna S.', 'BRUNA10', 10, 10, '11', '9', '9', '48519', '4851', '1347', false),
    ('Diego T.', 'DTV22', 0, 10, '6', '4', '4', '21960', '2196', '1398', false),
    ('Loja TecTV', 'TECTV', 10, 15, '7', '6', '6', '43146', '6474', '0', false) $$,
  'a tabela de parceiros');
select results_eq(
  $$ select (s.pago_em at time zone 'America/Sao_Paulo')::date, c.nome, s.vendas, s.valor_centavos
     from saques s join parceiros c on c.id = s.parceiro_id
     where s.pago_em >= '2026-11-04 00:00-03' order by 1 desc, s.pago_em $$,
  $$ values ('2026-12-01'::date, 'Loja TecTV', 6, 6474), ('2026-11-25', 'Carlos M.', 15, 18330),
    ('2026-11-25', 'Bruna S.', 6, 3504), ('2026-11-25', 'Diego T.', 2, 798) $$, 'os últimos repasses');
select is((select sum(valor_centavos) from saques where pago_em >= '2026-11-04 00:00-03'), 29106::bigint, 'R$ 291,06 pagos em 30 dias');
select is((select vendas || ' vendas, ' || valor_centavos || ', ' || pix_chave from saques where situacao = 'aguardando'),
  '3 vendas, 3234, carlos@example.com', 'o saque do Carlos esperando o Pix');
select results_eq(
  $$ select p.codigo, p.total_centavos, p.bonus_centavos from pedidos d join painel_pedidos p using (numero)
     where d.saque_id = (select id from saques where situacao = 'aguardando') order by p.criado_em desc $$,
  $$ values ('1E:2D:3C:4B:5A:69', 891, 178), ('5A:6B:7C:8D:9E:A0', 6291, 1258), ('AA:BB:CC:DD:EE:01', 8991, 1798) $$,
  'as três vendas deste saque');

-- Interessados
select results_eq(
  $$ select situacao, count(*)::integer from interessados group by 1 order by 1 $$,
  $$ values ('descartado', 1), ('em_conversa', 2), ('novo', 3), ('virou_parceiro', 4) $$, 'interessados por situação');

-- Painel do Carlos
set local request.jwt.claims to '{"sub": "c0000000-0000-4000-8000-000000000001"}';
delete from r;
insert into r select 'carlos', public.meu_resumo();
select is(v ->> 'a_receber_centavos', '7548', 'bônus a receber de R$ 75,48') from r;
select is(v ->> 'no_prazo_centavos', '4314', 'R$ 43,14 ainda no prazo') from r;
select is(v ->> 'no_prazo_vendas', '3', 'de 3 vendas') from r;
select is(v ->> 'libera_primeiro', '2026-12-10', 'a primeira libera em 10/12') from r;
select is(v ->> 'libera_ultimo', '2026-12-12', 'a última libera em 12/12') from r;
select is(v ->> 'disponivel_centavos', '0', 'nada disponível: o saque já foi pedido') from r;
select is(v ->> 'recebido_centavos', '18330', 'R$ 183,30 recebidos em 30 dias') from r;
select is(v ->> 'usaram', '25', '25 usaram o cupom') from r;
select is(v ->> 'pedidos', '25', 'em 25 pedidos') from r;
select results_eq(
  $$ select to_char(criado_em at time zone 'America/Sao_Paulo', 'DD/MM'), tv, plano, total_centavos, bonus_centavos, situacao, to_char(libera_em, 'DD/MM')
     from minhas_vendas(9) $$,
  $$ values ('03/12', '0E:10:••:••:40:5D', 'Anual', 6291, 1258, 'libera_em', '12/12'),
    ('03/12', 'EA:FB:••:••:2E:35', 'Anual', 6291, null, 'esperando_cliente', null),
    ('02/12', 'CA:DB:••:••:0E:13', 'Vitalício', 8991, 1798, 'libera_em', '11/12'),
    ('01/12', '1A:2B:••:••:5E:6F', 'Anual', 6291, 1258, 'libera_em', '10/12'),
    ('30/11', '2E:3D:••:••:6A:79', 'Anual', 6291, null, 'nao_pago', null),
    ('24/11', '1E:2D:••:••:5A:69', 'Mensal', 891, 178, 'aguardando_pagamento', '03/12'),
    ('22/11', '5A:6B:••:••:9E:A0', 'Anual', 6291, 1258, 'aguardando_pagamento', '01/12'),
    ('20/11', 'AA:BB:••:••:EE:01', 'Vitalício', 8991, 1798, 'aguardando_pagamento', '29/11'),
    ('16/11', '3E:4D:••:••:7A:89', 'Anual', 6291, 1258, 'recebido', '25/11') $$,
  'quem usou o cupom do Carlos');
select results_eq(
  $$ select to_char(coalesce(pago_em, pedido_em) at time zone 'America/Sao_Paulo', 'DD/MM'), valor_centavos, vendas, situacao
     from saques order by pedido_em desc $$,
  $$ values ('03/12', 3234, 3, 'aguardando'), ('25/11', 18330, 15, 'pago'), ('03/11', 15148, 12, 'pago'), ('06/10', 10157, 9, 'pago') $$,
  'os repasses do Carlos');

-- TV e celular
set local role anon;
set local request.jwt.claims to '';
delete from r;
insert into r select 'tv', public.situacao_tv('0E:10:20:30:40:5D', '402816');
select is(v ->> 'situacao', 'ativo', 'a TV das telas está ativa') from r;
select is(v #>> '{assinatura,nome}', 'Anual', 'no plano Anual') from r;
select is(v #>> '{assinatura,situacao}', 'ativa', 'restaurar plano encontra a assinatura') from r;
select is(public.ver_pedido('0E:10:20:30:40:5D', '402816') #>> '{pix,identificador}', 'SOFA1046', 'identificador do Pix');
select is(public.ver_cupom('abc123') ->> 'parceiro', 'Carlos M.', 'o link mostra de quem é a indicação');
select is(public.ofertas() #>> '{planos,1,por_mes_centavos}', '583', 'Anual equivale a R$ 5,83 por mês');
select is(public.ofertas() #>> '{planos,1,destaque}', 'true', 'Anual em destaque');

reset role;
select ok((select last_value >= 1047 from pg_sequences where sequencename = 'pedidos_numero_seq'), 'os próximos pedidos seguem a numeração das telas');
select is_empty($$ select 1 from pedidos where cliente_email !~ '@example\.com$' or cliente_whatsapp !~ '^00'
  union all select 1 from parceiros where pix_chave !~ '@example\.com$' or whatsapp !~ '^00'
  union all select 1 from interessados where whatsapp !~ '^00' $$, 'nenhum contato de verdade nos dados de exemplo');
select is((select count(*) from donos)::integer, 1, 'o seed não cria dono: só existe o deste teste');

select * from finish();
rollback;
