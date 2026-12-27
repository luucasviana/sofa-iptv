-- Formulário de interessados, cadastro do parceiro e convite.
begin;
select plan(34);
update privado.relogio set fixado_em = '2026-12-01 12:00-03';
delete from privado.tentativas;
insert into auth.users (id, phone) values
  ('d0000000-0000-4000-8000-0000000000dd', '5500999994001'),
  ('c0000000-0000-4000-8000-0000000000dd', '5500999994002'),
  ('c0000000-0000-4000-8000-0000000000de', '5500999994003');
insert into donos (usuario_id) values ('d0000000-0000-4000-8000-0000000000dd');
create temp table r (nome text, v jsonb);
grant all on r to public;

-- Formulário
set local role anon;
select is(public.quero_ser_parceiro('Fernanda Ramos', '(00) 9 4444-0001', 'loja'), '{"ok": true}', 'o interessado entra');
select is(public.quero_ser_parceiro('Outro Nome', '00944440001', 'outro'), '{"ok": true}', 'repetir o WhatsApp responde igual');
select is(public.quero_ser_parceiro('Fernanda Ramos', '00944440002', 'panfleto') ->> 'erro', 'divulga_invalido', 'só as cinco opções da tela');
select is(public.quero_ser_parceiro('Fernanda Ramos', '4444', 'loja') ->> 'erro', 'whatsapp_invalido', 'WhatsApp inválido');
select is(public.quero_ser_parceiro(' ', '00944440002', 'loja') ->> 'erro', 'nome_invalido', 'nome vazio');
select is((select count(*) from generate_series(1, 40) i
  where public.quero_ser_parceiro('Robô ' || i, '009333300' || lpad(i::text, 2, '0'), 'outro') ->> 'erro' = 'muitas_tentativas')::integer, 12,
  'o formulário para de aceitar depois de 30 envios em uma hora');
reset role;
select results_eq($$ select nome, situacao from interessados where whatsapp = '00944440001' $$, $$ values ('Fernanda Ramos', 'novo') $$,
  'uma linha por WhatsApp, com o primeiro nome enviado');

-- Cadastro
set local role authenticated;
set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-0000000000dd"}';
update interessados set situacao = 'em_conversa' where whatsapp = '00944440001';
select is((select situacao from interessados where whatsapp = '00944440001'), 'em_conversa', 'o dono marca que está em conversa');
select throws_ok($$ update interessados set situacao = 'virou_parceiro' where whatsapp = '00944440001' $$, '23514', null, 'virou parceiro só com o cadastro feito');
select throws_ok($$ select public.cadastrar_parceiro('Fernanda R.', '00944440001', 'FER 10!') $$, '23514', null, 'cupom só com letras e números');
select throws_ok($$ select public.cadastrar_parceiro('Fernanda R.', '00944440001', 'TFER10', 95, 10) $$, '23514', null, 'desconto acima de 90% é recusado');
insert into r select 'novo', public.cadastrar_parceiro('Fernanda R.', '(00) 94444-0001', 'tfer10', 10, 15, true,
  (select id from interessados where whatsapp = '00944440001'));
select is((select cupom || ' ' || desconto_pct || '/' || bonus_pct from parceiros where whatsapp = '00944440001'), 'TFER10 10/15', 'parceiro cadastrado');
select is((select situacao from interessados where whatsapp = '00944440001'), 'virou_parceiro', 'e o interessado virou parceiro');
select throws_ok($$ select public.cadastrar_parceiro('Copiador', '00944440009', 'TFER10') $$, '23505', null, 'dois parceiros não têm o mesmo cupom');
select is((select length(v ->> 'convite') from r), 32, 'o código do convite é longo demais para adivinhar');
select is((select (v ->> 'expira_em')::timestamptz from r), '2026-12-08 12:00-03'::timestamptz, 'o convite vale 7 dias');
insert into r select 'padrao', public.cadastrar_parceiro('Sem Porcentagem', '00944440003', 'TPADRAO');
select is((select desconto_pct || '/' || bonus_pct from parceiros where cupom = 'TPADRAO'), '10/10', 'sem porcentagem, vale o padrão de Ajustes');

-- Convite
reset role;
select is((select count(*) from convites c, r where r.nome = 'novo' and c.codigo_hash = r.v ->> 'convite')::integer, 0, 'o banco guarda só o resumo do convite');
set local role anon;
set local request.jwt.claims to '';
select is(public.ver_convite(v ->> 'convite') ->> 'nome', 'Fernanda R.', 'o convite mostra de quem é') from r where nome = 'novo';
select is(public.ver_convite('8K2M-TFER10') ->> 'erro', 'convite_invalido', 'convite inventado');
select throws_ok($$ select public.aceitar_convite(v ->> 'convite', 'c0000000-0000-4000-8000-0000000000dd') from r where nome = 'novo' $$, '42501', null,
  'o visitante não aceita direto: passa pelo servidor');
set local role service_role;
select is(public.aceitar_convite(v ->> 'convite') ->> 'erro', 'falta_usuario', 'sem usuário não há acesso') from r where nome = 'novo';
select is(public.aceitar_convite(v ->> 'convite', 'd0000000-0000-4000-8000-0000000000dd') ->> 'erro', 'usuario_em_uso', 'o dono não vira parceiro') from r where nome = 'novo';
select is(public.aceitar_convite(v ->> 'convite', 'c0000000-0000-4000-8000-0000000000dd') ->> 'usuario_id', 'c0000000-0000-4000-8000-0000000000dd',
  'o parceiro ganha acesso') from r where nome = 'novo';
select is(public.aceitar_convite(v ->> 'convite', 'c0000000-0000-4000-8000-0000000000de') ->> 'erro', 'convite_usado', 'o convite funciona uma vez só') from r where nome = 'novo';
set local role anon;
select is(public.ver_convite(v ->> 'convite') ->> 'erro', 'convite_usado', 'e a página avisa') from r where nome = 'novo';

-- Vencido, trocado e senha esquecida
reset role;
update privado.relogio set fixado_em = '2026-12-08 12:00-03';
set local role service_role;
select is(public.aceitar_convite(v ->> 'convite', 'c0000000-0000-4000-8000-0000000000de') ->> 'erro', 'convite_vencido', 'depois de 7 dias não vale') from r where nome = 'padrao';
set local role authenticated;
set local request.jwt.claims to '{"sub": "d0000000-0000-4000-8000-0000000000dd"}';
insert into r select 'padrao2', public.criar_convite((v ->> 'parceiro_id')::uuid) from r where nome = 'padrao';
insert into r select 'senha', public.criar_convite((v ->> 'parceiro_id')::uuid) from r where nome = 'novo';
set local role service_role;
select is(public.aceitar_convite(v ->> 'convite', 'c0000000-0000-4000-8000-0000000000de') ->> 'erro', 'convite_invalido', 'o convite novo apaga o antigo') from r where nome = 'padrao';
select is(public.aceitar_convite(v ->> 'convite', 'c0000000-0000-4000-8000-0000000000dd') ->> 'erro', 'usuario_em_uso', 'um usuário não serve a dois parceiros') from r where nome = 'padrao2';
select is(public.aceitar_convite(v ->> 'convite', 'c0000000-0000-4000-8000-0000000000de') ->> 'erro', 'usuario_em_uso', 'convite de senha nova não troca o dono da conta') from r where nome = 'senha';
select is(public.aceitar_convite(v ->> 'convite') ->> 'usuario_id', 'c0000000-0000-4000-8000-0000000000dd', 'e devolve quem deve receber a senha') from r where nome = 'senha';

-- Pausar o cupom e adivinhar convite
set local role authenticated;
update parceiros set cupom_ativo = false where cupom = 'TFER10';
set local role anon;
select is(public.ver_cupom('TFER10') ->> 'erro', 'cupom_invalido', 'o dono pausa o cupom sem apagar o parceiro');
select is((select count(*) from generate_series(1, 40) i where public.ver_convite('chute' || i) ->> 'erro' = 'muitas_tentativas')::integer > 0, true,
  'quem chuta convites para de receber resposta');
select is(public.ver_convite(v ->> 'convite') ->> 'erro', 'muitas_tentativas', 'nem se acertar') from r where nome = 'padrao2';

select * from finish();
rollback;
