-- TV sem conta: código e chave, lista cifrada e teste grátis único.
begin;
select plan(38);
update privado.relogio set fixado_em = '2026-12-01 12:00-03';
delete from privado.tentativas;
create temp table r (v jsonb);
grant all on r to public;
set local role anon;

-- Cadastro da TV
select is(public.abrir_app('FE:00:00:00:00:01', '123456') ->> 'situacao', 'novo', 'a TV entra sozinha ao abrir o app');
select is(public.abrir_app('fe:00:00:00:00:01', '123456') ->> 'ok', 'true', 'reinstalar com o mesmo código e chave entra de novo');
select is(public.abrir_app('FE:00:00:00:00:01', '654321') ->> 'erro', 'codigo_ou_chave', 'chave errada não entra');
select is(public.abrir_app('FE:00', '123456') ->> 'erro', 'codigo_ou_chave', 'código fora do formato é recusado');
select is(public.abrir_app('FE:00:00:00:00:02', '12345') ->> 'erro', 'codigo_ou_chave', 'chave com 5 números é recusada');
select is(public.situacao_tv('FE:00:00:00:00:99', '123456') ->> 'erro', 'codigo_ou_chave', 'TV desconhecida dá a mesma resposta de chave errada');
select is(public.situacao_tv('FE:00:00:00:00:01', null) ->> 'erro', 'codigo_ou_chave', 'sem chave não entra');
select is(public.situacao_tv(null, null) ->> 'erro', 'codigo_ou_chave', 'sem código não entra');
select is(public.situacao_tv('FE:00:00:00:00:01', '123456') #>> '{assinatura,situacao}', 'nunca', 'restaurar plano: nunca assinou');

reset role;
select isnt((select chave_hash from aparelhos where codigo = 'FE:00:00:00:00:01'), '123456', 'a chave não fica em texto aberto');
select is((select count(*) from aparelhos where codigo = 'FE:00:00:00:00:01')::integer, 1, 'uma linha por TV');

-- Lista
set local role anon;
select is(public.lista_carregada('FE:00:00:00:00:01', '123456') ->> 'erro', 'sem_lista', 'sem lista o teste não começa');
select is(public.salvar_lista('FE:00:00:00:00:01', '123456', 'senha', 'http://servidor.example.com:8080 usuario1 12345678', 1) ->> 'erro',
  'lista_invalida', 'lista em texto aberto é recusada');
select is(public.salvar_lista('FE:00:00:00:00:01', '123456', 'outro', 'AAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB.Q0lGUkE', 1) ->> 'erro',
  'lista_invalida', 'tipo de lista desconhecido é recusado');
select is(public.salvar_lista('FE:00:00:00:00:01', '000000', 'senha', 'AAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB.Q0lGUkE', 1) ->> 'erro',
  'codigo_ou_chave', 'sem a chave certa ninguém troca a lista');
select is(public.salvar_lista('FE:00:00:00:00:01', '123456', 'senha', 'AAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB.Q0lGUkE', 1) #>> '{lista,tipo}',
  'senha', 'lista cifrada é guardada');
select is(public.ler_lista('FE:00:00:00:00:01', '123456') ->> 'dados_cifrados', 'AAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB.Q0lGUkE',
  'a TV recebe a lista de volta depois de reinstalar');
select is(public.ler_lista('FE:00:00:00:00:01', '111111') ->> 'dados_cifrados', null, 'com a chave errada a lista não sai');
select is(public.situacao_tv('FE:00:00:00:00:01', '123456') ->> 'situacao', 'novo', 'guardar a lista ainda não começa o teste');

-- Teste grátis
insert into r select public.lista_carregada('FE:00:00:00:00:01', '123456');
select is(v ->> 'situacao', 'em_teste', 'a primeira lista que carrega começa o teste') from r;
select is((v #>> '{teste,fim}')::timestamptz, '2026-12-08 12:00-03'::timestamptz, 'são 7 dias') from r;
select is(v ->> 'avisar_fim', 'false', 'com 7 dias de sobra não há aviso') from r;

reset role;
update privado.relogio set fixado_em = '2026-12-06 09:00-03';
set local role anon;
select is(public.situacao_tv('FE:00:00:00:00:01', '123456') ->> 'avisar_fim', 'true', 'faltando 2 dias a TV avisa');
select is(public.salvar_lista('FE:00:00:00:00:01', '123456', 'link', 'CCCCCCCCCCCCCCCC.DDDDDDDDDDDDDDDDDDDDDD.T1VUUkE', 1) #>> '{lista,carregada_em}',
  null, 'trocar a lista pede para carregar de novo');
select is((public.lista_carregada('FE:00:00:00:00:01', '123456') #>> '{teste,fim}')::timestamptz, '2026-12-08 12:00-03'::timestamptz,
  'trocar a lista não reinicia o teste');

reset role;
update privado.relogio set fixado_em = '2026-12-08 12:00-03';
set local role anon;
select is(public.situacao_tv('FE:00:00:00:00:01', '123456') ->> 'situacao', 'teste_encerrado', 'no fim dos 7 dias o teste acaba');
select is(public.lista_carregada('FE:00:00:00:00:01', '123456') ->> 'situacao', 'teste_encerrado', 'carregar a lista de novo não dá outro teste');
select is(public.abrir_app('FE:00:00:00:00:01', '123456') ->> 'situacao', 'teste_encerrado', 'nem abrir o app de novo');

reset role;
select throws_ok($$ update aparelhos set teste_inicio = null, teste_fim = null where codigo = 'FE:00:00:00:00:01' $$, 'P0001', null,
  'nem uma função nova do banco consegue reiniciar o teste');
update ajustes set teste_ligado = false;
set local role anon;
select is(public.abrir_app('FE:00:00:00:00:03', '123456') ->> 'ok', 'true', 'outra TV entra');
select is(public.salvar_lista('FE:00:00:00:00:03', '123456', 'link', 'AAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB.Q0lGUkE', 1) ->> 'ok', 'true', 'e guarda a lista');
select is(public.lista_carregada('FE:00:00:00:00:03', '123456') ->> 'situacao', 'novo', 'com o teste desligado em Ajustes ele não começa');

-- Adivinhar a chave. As chamadas acima já erraram algumas vezes: começa do zero.
reset role;
delete from privado.tentativas;
set local role anon;
select results_eq($$ select public.situacao_tv('FE:00:00:00:00:01', lpad(i::text, 6, '0')) ->> 'erro' from generate_series(1, 6) i $$,
  $$ values ('codigo_ou_chave'), ('codigo_ou_chave'), ('codigo_ou_chave'), ('codigo_ou_chave'), ('codigo_ou_chave'), ('muitas_tentativas') $$,
  'na sexta tentativa a TV trava');
select is(public.situacao_tv('FE:00:00:00:00:01', '123456') ->> 'erro', 'muitas_tentativas', 'travada, nem a chave certa revela que acertou');
select is(public.situacao_tv('FE:00:00:00:00:03', '123456') ->> 'ok', 'true', 'as outras TVs seguem funcionando');
reset role;
update privado.tentativas set desde = now() - interval '16 minutes' where acao = 'chave';
set local role anon;
select is(public.situacao_tv('FE:00:00:00:00:01', '123456') ->> 'ok', 'true', 'depois de 15 minutos destrava');
select is(public.situacao_tv('FE:00:00:00:00:01', '999999') ->> 'erro', 'codigo_ou_chave', 'e a contagem recomeça');

-- Encher o banco de TVs
reset role;
insert into privado.tentativas (acao, quem, quantidade) values ('tv_nova', 'todas', 500)
on conflict (acao, quem) do update set quantidade = 500;
set local role anon;
select is(public.abrir_app('FE:00:00:00:00:04', '123456') ->> 'erro', 'muitas_tentativas', 'há um teto de TVs novas por hora');

select * from finish();
rollback;
