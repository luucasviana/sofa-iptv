-- Nada aberto por esquecimento: vale para o que existe hoje e para a próxima tabela ou função.
begin;
select plan(11);

select is_empty(
  $$ select c.oid::regclass from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in ('public', 'privado') and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'toda tabela tem RLS ligada');

select is_empty(
  $$ select c.oid::regclass, p.papel, d.direito
     from pg_class c join pg_namespace n on n.oid = c.relnamespace,
       unnest(array['anon', 'service_role']) p (papel),
       unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) d (direito)
     where n.nspname in ('public', 'privado') and c.relkind in ('r', 'p', 'v', 'm')
       and (has_table_privilege(p.papel, c.oid, d.direito)
         or (d.direito in ('SELECT', 'INSERT', 'UPDATE', 'REFERENCES') and has_any_column_privilege(p.papel, c.oid, d.direito))) $$,
  'visitante e servidor não alcançam tabela nem view');

select is_empty(
  $$ select c.oid::regclass, d.direito
     from pg_class c join pg_namespace n on n.oid = c.relnamespace, unnest(array['INSERT', 'DELETE', 'TRUNCATE']) d (direito)
     where n.nspname in ('public', 'privado') and c.relkind in ('r', 'p', 'v') and has_table_privilege('authenticated', c.oid, d.direito) $$,
  'quem está logado não insere nem apaga direto em tabela nenhuma');

select set_eq(
  $$ select (a.attrelid::regclass::text || '.' || a.attname) from pg_attribute a
     join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in ('public', 'privado') and c.relkind in ('r', 'v') and a.attnum > 0 and not a.attisdropped
       and has_column_privilege('authenticated', c.oid, a.attnum, 'UPDATE') $$,
  $$ values ('ajustes.aviso_dias'), ('ajustes.bonus_padrao'), ('ajustes.cancelar_apos_horas'), ('ajustes.desconto_padrao'),
    ('ajustes.email_recibos'), ('ajustes.pagina_assinatura'), ('ajustes.pix_chave'), ('ajustes.pix_nome'),
    ('ajustes.plano_destaque'), ('ajustes.teste_dias'), ('ajustes.teste_ligado'), ('ajustes.whatsapp_suporte'),
    ('interessados.situacao'), ('parceiros.bonus_pct'), ('parceiros.cupom_ativo'), ('parceiros.desconto_pct'),
    ('parceiros.nome'), ('parceiros.whatsapp'), ('planos.a_venda'), ('planos.preco_centavos') $$,
  'colunas que alguém logado pode mudar direto: a chave Pix e o cupom do parceiro não estão aqui');

select is_empty(
  $$ select a.attrelid::regclass, a.attname from pg_attribute a join pg_class c on c.oid = a.attrelid
     where (c.oid in ('public.listas'::regclass, 'public.convites'::regclass, 'public.donos'::regclass)
         or (c.oid = 'public.aparelhos'::regclass and a.attname = 'chave_hash'))
       and a.attnum > 0 and has_column_privilege('authenticated', c.oid, a.attnum, 'SELECT') $$,
  'lista do cliente, convites, donos e chave da TV: ninguém lê direto');

select is_empty(
  $$ select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'privado') and not exists (
       select 1 from unnest(p.proconfig) c where c = 'search_path=""') $$,
  'toda função tem search_path fixo');

select set_eq(
  $$ select p.proname::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'privado') and has_function_privilege('anon', p.oid, 'EXECUTE') $$,
  $$ values ('abrir_app'), ('avisar_pagamento'), ('calcular_compra'), ('criar_pedido'), ('ler_lista'), ('lista_carregada'),
    ('ofertas'), ('quero_ser_parceiro'), ('salvar_lista'), ('situacao_tv'), ('ver_convite'), ('ver_cupom'), ('ver_pedido') $$,
  'o visitante chama só estas funções');

select set_eq(
  $$ select p.proname::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'privado') and has_function_privilege('service_role', p.oid, 'EXECUTE') $$,
  $$ values ('aceitar_convite') $$, 'o servidor chama só o fim do convite');

select ok(not has_function_privilege('authenticated', 'public.aceitar_convite(text, uuid)', 'EXECUTE'),
  'quem está logado não aceita convite sozinho');

select is_empty(
  $$ select c.oid::regclass from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in ('public', 'privado') and c.relkind = 'v'
       and not coalesce(c.reloptions @> array['security_invoker=true'], false) $$,
  'toda view respeita as regras de quem consulta');

-- Uma tabela e uma função criadas amanhã nascem fechadas.
create table public.tabela_nova (id integer);
create function public.funcao_nova() returns integer language sql as 'select 1';
select ok(
  not has_table_privilege('anon', 'public.tabela_nova', 'SELECT')
  and not has_table_privilege('authenticated', 'public.tabela_nova', 'SELECT')
  and not has_function_privilege('anon', 'public.funcao_nova()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.funcao_nova()', 'EXECUTE'),
  'o que for criado depois nasce fechado');

select * from finish();
rollback;
