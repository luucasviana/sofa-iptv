-- Painel do dono e painel do parceiro. Aqui, diferente das funções da TV, recusa vira erro
-- com mensagem pronta para a tela.

create function public.quem_sou() returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when privado.eh_dono() then 'dono'
    when exists (select 1 from public.parceiros c where c.usuario_id = (select auth.uid())) then 'parceiro'
  end;
$$;

-- Dono: pedidos -----------------------------------------------------------------------

-- Libera a TV e faz o bônus do parceiro valer, tudo ou nada. Repetir não muda nada.
create function public.confirmar_pedido(p_numero bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v public.pedidos;
  v_periodo record;
begin
  perform privado.exigir_dono();
  -- A TV é travada antes do pedido, na mesma ordem de criar_pedido, para não haver impasse.
  perform 1 from public.aparelhos a
  where a.id = (select d.aparelho_id from public.pedidos d where d.numero = p_numero) for update;
  select * into v from public.pedidos d where d.numero = p_numero for update;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0002';
  elsif v.situacao = 'cancelado' then
    raise exception 'Este pedido foi cancelado.' using errcode = 'P0001';
  end if;

  if v.situacao = 'aguardando' then
    if exists (select 1 from public.assinaturas s where s.aparelho_id = v.aparelho_id and s.fim is null) then
      raise exception 'Esta TV já tem o plano Vitalício.' using errcode = 'P0001';
    end if;
    select * into v_periodo from privado.proximo_periodo(v.aparelho_id, v.plano);
    update public.pedidos set
      situacao = 'confirmado', confirmado_em = privado.agora(), confirmado_por = (select auth.uid())
    where numero = p_numero;
    insert into public.assinaturas (aparelho_id, plano, pedido_numero, inicio, fim)
    values (v.aparelho_id, v.plano, p_numero, v_periodo.inicio, v_periodo.fim);
  end if;

  return (
    select jsonb_build_object('numero', d.numero, 'ja_estava_confirmado', v.situacao = 'confirmado',
      'plano', d.plano, 'valido_ate', s.fim, 'total_centavos', d.total_centavos,
      'bonus_centavos', d.bonus_centavos, 'cliente_nome', d.cliente_nome, 'cliente_email', d.cliente_email)
    from public.pedidos d join public.assinaturas s on s.pedido_numero = d.numero
    where d.numero = p_numero
  );
end;
$$;

-- Recusar um pedido: o Pix não caiu.
create function public.cancelar_pedido(p_numero bigint) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_situacao text;
begin
  perform privado.exigir_dono();
  select d.situacao into v_situacao from public.pedidos d where d.numero = p_numero for update;
  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0002';
  elsif v_situacao = 'confirmado' then
    raise exception 'Este pedido já foi confirmado.' using errcode = 'P0001';
  end if;
  update public.pedidos set situacao = 'cancelado', cancelado_em = privado.agora()
  where numero = p_numero and situacao = 'aguardando';
end;
$$;

-- Dono: aparelhos ---------------------------------------------------------------------

-- "Liberar aparelho": dá um período sem pagamento. Não conta como compra, então o cupom
-- continua valendo. TV já ativa é recusada, e assim um clique repetido não soma dois períodos.
create function public.liberar_aparelho(p_codigo text, p_plano text) returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare
  v_aparelho uuid;
  v_periodo record;
begin
  perform privado.exigir_dono();
  select a.id into v_aparelho from public.aparelhos a where a.codigo = upper(btrim(p_codigo)) for update;
  if not found then
    raise exception 'Nenhuma TV com este código.' using errcode = 'P0002';
  elsif not exists (select 1 from public.planos p where p.codigo = p_plano) then
    raise exception 'Plano não encontrado.' using errcode = 'P0002';
  elsif exists (
    select 1 from public.assinaturas s
    where s.aparelho_id = v_aparelho and (s.fim is null or s.fim > privado.agora())
  ) then
    raise exception 'Esta TV já está ativa.' using errcode = 'P0001';
  end if;
  select * into v_periodo from privado.proximo_periodo(v_aparelho, p_plano);
  insert into public.assinaturas (aparelho_id, plano, inicio, fim, liberada_por)
  values (v_aparelho, p_plano, v_periodo.inicio, v_periodo.fim, (select auth.uid()));
  return v_periodo.fim;
end;
$$;

-- Dono: parceiros ---------------------------------------------------------------------

-- Gera o link de acesso. O código aparece só nesta resposta; o anterior deixa de valer.
create function public.criar_convite(p_parceiro uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_codigo text := encode(extensions.gen_random_bytes(16), 'hex');
  v_expira timestamptz := privado.agora() + interval '7 days';
begin
  perform privado.exigir_dono();
  perform 1 from public.parceiros c where c.id = p_parceiro for update;
  if not found then
    raise exception 'Parceiro não encontrado.' using errcode = 'P0002';
  end if;
  delete from public.convites where parceiro_id = p_parceiro and usado_em is null;
  insert into public.convites (parceiro_id, codigo_hash, criado_em, expira_em)
  values (p_parceiro, encode(sha256(convert_to(v_codigo, 'UTF8')), 'hex'), privado.agora(), v_expira);
  return jsonb_build_object('parceiro_id', p_parceiro, 'convite', v_codigo, 'expira_em', v_expira);
end;
$$;

-- Porcentagem vazia usa o padrão de Ajustes. Devolve o convite pronto para enviar.
create function public.cadastrar_parceiro(
  p_nome text, p_whatsapp text, p_cupom text,
  p_desconto_pct integer default null, p_bonus_pct integer default null,
  p_cupom_ativo boolean default true, p_interessado uuid default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_parceiro uuid;
begin
  perform privado.exigir_dono();
  insert into public.parceiros (nome, whatsapp, cupom, desconto_pct, bonus_pct, cupom_ativo, criado_em)
  select btrim(p_nome), privado.celular(p_whatsapp), upper(btrim(p_cupom)),
    coalesce(p_desconto_pct, j.desconto_padrao), coalesce(p_bonus_pct, j.bonus_padrao),
    p_cupom_ativo, privado.agora()
  from public.ajustes j
  returning id into v_parceiro;
  if p_interessado is not null then
    update public.interessados set situacao = 'virou_parceiro', parceiro_id = v_parceiro
    where id = p_interessado and parceiro_id is null;
    if not found then
      raise exception 'Este interessado não existe ou já virou parceiro.' using errcode = 'P0001';
    end if;
  end if;
  return public.criar_convite(v_parceiro);
end;
$$;

-- "Pagamento efetuado". A chave que o dono copiou vai junto: se o parceiro trocou a chave
-- nesse meio-tempo, o banco avisa em vez de registrar um Pix que foi para o lugar errado.
create function public.marcar_saque_pago(p_saque uuid, p_pix_chave text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v public.saques;
begin
  perform privado.exigir_dono();
  select * into v from public.saques s where s.id = p_saque for update;
  if not found then
    raise exception 'Saque não encontrado.' using errcode = 'P0002';
  end if;
  if v.situacao = 'aguardando' then
    if v.pix_chave is distinct from p_pix_chave then
      raise exception 'A chave Pix do parceiro mudou. Confira antes de marcar como pago.' using errcode = 'P0001';
    end if;
    update public.saques set situacao = 'pago', pago_em = privado.agora(), pago_por = (select auth.uid())
    where id = p_saque;
  end if;
  return jsonb_build_object('saque_id', v.id, 'ja_estava_pago', v.situacao = 'pago',
    'valor_centavos', v.valor_centavos, 'vendas', v.vendas);
end;
$$;

-- Parceiro ----------------------------------------------------------------------------

create function privado.meu_parceiro() returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare
  v uuid;
begin
  select c.id into v from public.parceiros c where c.usuario_id = (select auth.uid());
  if not found then
    raise exception 'Só um parceiro pode fazer isso.' using errcode = '42501';
  end if;
  return v;
end;
$$;

-- Única porta para a chave Pix: nem o dono muda. Um saque ainda não pago acompanha a troca.
create function public.salvar_chave_pix(p_tipo text, p_chave text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_parceiro uuid := privado.meu_parceiro();
  v_chave text := case p_tipo
    when 'email' then lower(btrim(p_chave))
    when 'aleatoria' then lower(btrim(p_chave))
    when 'cpf' then regexp_replace(p_chave, '\D', '', 'g')
    when 'cnpj' then upper(regexp_replace(p_chave, '[^0-9A-Za-z]', '', 'g'))
    when 'celular' then '+55' || privado.celular(p_chave)
  end;
begin
  if v_chave is null then
    raise exception 'Confira a chave Pix.' using errcode = 'P0001';
  end if;
  begin
    update public.parceiros set pix_tipo = p_tipo, pix_chave = v_chave where id = v_parceiro;
  exception when check_violation then
    raise exception 'Confira a chave Pix.' using errcode = 'P0001';
  end;
  update public.saques set pix_tipo = p_tipo, pix_chave = v_chave
  where parceiro_id = v_parceiro and situacao = 'aguardando';
end;
$$;

-- Pede todo o valor disponível, de uma vez.
create function public.pedir_saque() returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_parceiro public.parceiros;
  v_valor integer;
  v_vendas integer;
  v_saque uuid;
  v_marcadas integer;
begin
  -- Trava o parceiro: dois toques em "Solicitar saque" entram em fila.
  select * into v_parceiro from public.parceiros c where c.id = privado.meu_parceiro() for update;
  if v_parceiro.pix_chave is null then
    raise exception 'Cadastre a sua chave Pix antes de pedir o saque.' using errcode = 'P0001';
  elsif exists (
    select 1 from public.saques s where s.parceiro_id = v_parceiro.id and s.situacao = 'aguardando'
  ) then
    raise exception 'Você já tem um saque esperando pagamento.' using errcode = 'P0001';
  end if;

  select sum(d.bonus_centavos), count(*) into v_valor, v_vendas from public.pedidos d
  where d.parceiro_id = v_parceiro.id and d.situacao = 'confirmado' and d.saque_id is null
    and d.bonus_centavos > 0 and d.libera_em <= privado.hoje();
  if v_vendas = 0 then
    raise exception 'Nenhum bônus disponível para saque ainda.' using errcode = 'P0001';
  end if;

  insert into public.saques (parceiro_id, valor_centavos, vendas, pix_tipo, pix_chave, pedido_em)
  values (v_parceiro.id, v_valor, v_vendas, v_parceiro.pix_tipo, v_parceiro.pix_chave, privado.agora())
  returning id into v_saque;
  update public.pedidos d set saque_id = v_saque
  where d.parceiro_id = v_parceiro.id and d.situacao = 'confirmado' and d.saque_id is null
    and d.bonus_centavos > 0 and d.libera_em <= privado.hoje();
  get diagnostics v_marcadas = row_count;
  if v_marcadas <> v_vendas then
    raise exception 'As vendas mudaram durante o pedido. Tente de novo.' using errcode = '40001';
  end if;
  return jsonb_build_object('saque_id', v_saque, 'valor_centavos', v_valor, 'vendas', v_vendas);
end;
$$;

-- "Quem usou o seu cupom". Sai daqui já com o código da TV mascarado e sem o contato do cliente.
create function public.minhas_vendas(p_limite integer default 20, p_pular integer default 0)
returns table (
  numero bigint, criado_em timestamptz, tv text, plano text,
  total_centavos integer, bonus_centavos integer, situacao text, libera_em date
)
language sql stable security definer set search_path = ''
as $$
  select d.numero, d.criado_em,
    left(a.codigo, 5) || ':••:••:' || right(a.codigo, 5),
    p.nome, d.total_centavos,
    case when d.situacao = 'confirmado' then d.bonus_centavos end,
    case
      when privado.situacao_do_pedido(d.situacao, d.criado_em, d.avisou_em) = 'cancelado' then 'nao_pago'
      when d.situacao = 'aguardando' then 'esperando_cliente'
      when s.situacao = 'pago' then 'recebido'
      when s.situacao = 'aguardando' then 'aguardando_pagamento'
      when d.libera_em <= privado.hoje() then 'disponivel'
      else 'libera_em'
    end,
    d.libera_em
  from public.pedidos d
  join public.aparelhos a on a.id = d.aparelho_id
  join public.planos p on p.codigo = d.plano
  left join public.saques s on s.id = d.saque_id
  where d.parceiro_id = privado.meu_parceiro()
  order by d.criado_em desc, d.numero desc
  limit least(greatest(p_limite, 0), 100) offset greatest(p_pular, 0);
$$;

-- Números de um parceiro. O período vale para as contagens; o bônus a receber é o de agora.
create function privado.numeros_do_parceiro(p_parceiro uuid, p_inicio date, p_fim date) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'usaram', count(distinct d.aparelho_id) filter (where privado.dia(d.criado_em) between p_inicio and p_fim),
    'pedidos', count(*) filter (where privado.dia(d.criado_em) between p_inicio and p_fim),
    'pagaram', count(*) filter (where privado.dia(d.confirmado_em) between p_inicio and p_fim),
    'ativos', count(*) filter (where privado.dia(d.confirmado_em) between p_inicio and p_fim and t.situacao = 'ativo'),
    'vendas_centavos', coalesce(sum(d.total_centavos) filter (where privado.dia(d.confirmado_em) between p_inicio and p_fim), 0),
    'bonus_centavos', coalesce(sum(d.bonus_centavos) filter (where privado.dia(d.confirmado_em) between p_inicio and p_fim), 0),
    'a_receber_centavos', coalesce(sum(d.bonus_centavos)
      filter (where d.situacao = 'confirmado' and s.situacao is distinct from 'pago'), 0),
    'no_prazo_centavos', coalesce(sum(d.bonus_centavos)
      filter (where d.situacao = 'confirmado' and d.libera_em > privado.hoje()), 0),
    'no_prazo_vendas', count(*) filter (where d.situacao = 'confirmado' and d.bonus_centavos > 0 and d.libera_em > privado.hoje()),
    'libera_primeiro', min(d.libera_em) filter (where d.bonus_centavos > 0 and d.libera_em > privado.hoje()),
    'libera_ultimo', max(d.libera_em) filter (where d.bonus_centavos > 0 and d.libera_em > privado.hoje()),
    'disponivel_centavos', coalesce(sum(d.bonus_centavos)
      filter (where d.situacao = 'confirmado' and d.saque_id is null and d.libera_em <= privado.hoje()), 0),
    'disponivel_vendas', count(*) filter (where d.situacao = 'confirmado' and d.bonus_centavos > 0
      and d.saque_id is null and d.libera_em <= privado.hoje()),
    'recebido_centavos', (
      select coalesce(sum(r.valor_centavos), 0) from public.saques r
      where r.parceiro_id = p_parceiro and privado.dia(r.pago_em) between p_inicio and p_fim)
  )
  from public.pedidos d
  join privado.situacao_aparelhos t on t.aparelho_id = d.aparelho_id
  left join public.saques s on s.id = d.saque_id
  where d.parceiro_id = p_parceiro;
$$;

create function public.meu_resumo(p_inicio date default null, p_fim date default null) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select privado.numeros_do_parceiro(privado.meu_parceiro(),
    coalesce(p_inicio, privado.hoje() - 29), coalesce(p_fim, privado.hoje()));
$$;

-- Telas do dono -----------------------------------------------------------------------
-- As duas listas são views que respeitam as regras de acesso: quem não é dono vê zero linhas.

create view public.painel_pedidos with (security_invoker = true) as
select d.numero, 'SOFA' || d.numero as identificador_pix, d.criado_em, a.codigo,
  d.cliente_nome, d.cliente_email, d.cliente_whatsapp,
  d.plano, p.nome as plano_nome, d.renovacao,
  d.cupom, c.nome as parceiro, d.desconto_pct, d.bonus_pct,
  d.preco_centavos, d.desconto_centavos, d.total_centavos,
  case when d.cupom is not null then d.bonus_centavos end as bonus_centavos,
  privado.situacao_do_pedido(d.situacao, d.criado_em, d.avisou_em) as situacao,
  d.avisou_em, d.confirmado_em, d.cancelado_em,
  -- Confirmado: até quando valeu. Ainda não: até quando valeria se fosse confirmado agora.
  case when d.situacao = 'confirmado' then s.fim
    when d.situacao = 'aguardando' then (privado.proximo_periodo(d.aparelho_id, d.plano)).fim end as valido_ate
from public.pedidos d
join public.aparelhos a on a.id = d.aparelho_id
join public.planos p on p.codigo = d.plano
left join public.parceiros c on c.id = d.parceiro_id
left join public.assinaturas s on s.pedido_numero = d.numero;

create view public.painel_aparelhos with (security_invoker = true) as
select a.codigo, t.situacao, t.dias_restantes,
  t.situacao = 'ativo' and t.dias_restantes <= 7 as vence_em_7_dias,
  t.plano, p.nome as plano_nome,
  case when t.plano is not null then t.fim else a.teste_fim end as valido_ate,
  u.cliente_nome, u.cliente_whatsapp, k.cupom,
  o.numero as pedido_aberto, o.plano as pedido_aberto_plano, o.renovacao as pedido_aberto_renovacao,
  a.ultimo_acesso, a.criado_em
from public.aparelhos a
join privado.situacao_aparelhos t on t.aparelho_id = a.id
left join public.planos p on p.codigo = t.plano
left join lateral (
  select d.cliente_nome, d.cliente_whatsapp from public.pedidos d
  where d.aparelho_id = a.id order by d.criado_em desc, d.numero desc limit 1
) u on true
left join lateral (
  select d.cupom from public.pedidos d
  where d.aparelho_id = a.id and d.cupom is not null and d.situacao <> 'cancelado'
  order by d.criado_em desc limit 1
) k on true
left join public.pedidos o on o.aparelho_id = a.id
  and privado.situacao_do_pedido(o.situacao, o.criado_em, o.avisou_em) = 'aguardando';

create function public.painel_parceiros(p_inicio date default null, p_fim date default null)
returns table (
  id uuid, nome text, whatsapp text, cupom text, cupom_ativo boolean, desconto_pct smallint, bonus_pct smallint,
  pix_tipo text, pix_chave text, tem_acesso boolean, saque_aberto uuid, numeros jsonb
)
language plpgsql stable set search_path = ''
as $$
begin
  perform privado.exigir_dono();
  return query
  select c.id, c.nome, c.whatsapp, c.cupom, c.cupom_ativo, c.desconto_pct, c.bonus_pct,
    c.pix_tipo, c.pix_chave, c.usuario_id is not null, s.id,
    privado.numeros_do_parceiro(c.id, coalesce(p_inicio, privado.hoje() - 29), coalesce(p_fim, privado.hoje()))
  from public.parceiros c
  left join public.saques s on s.parceiro_id = c.id and s.situacao = 'aguardando'
  order by c.criado_em, c.nome;
end;
$$;

-- Visão geral. Sem datas, vale para os últimos 30 dias, contando hoje.
create function public.painel_resumo(p_inicio date default null, p_fim date default null) returns jsonb
language plpgsql stable set search_path = ''
as $$
declare
  v_fim date := coalesce(p_fim, privado.hoje());
  v_inicio date := coalesce(p_inicio, v_fim - 29);
  v_dias integer := v_fim - v_inicio + 1;
  v_vendas jsonb;
  v_antes bigint;
  v_tvs jsonb;
  v_novos bigint;
  v_sem_assinar bigint;
begin
  perform privado.exigir_dono();
  if v_dias not between 1 and 731 then
    raise exception 'Escolha um período de até dois anos.' using errcode = 'P0001';
  end if;

  select jsonb_build_object(
    'pagamentos', count(*),
    'faturamento_centavos', coalesce(sum(d.total_centavos), 0),
    'bonus_centavos', coalesce(sum(d.bonus_centavos), 0),
    'liquido_centavos', coalesce(sum(d.total_centavos - d.bonus_centavos), 0),
    'com_cupom', count(d.cupom),
    'renovaram', count(*) filter (where d.renovacao),
    'novos', count(*) filter (where not d.renovacao)
  ), count(*) filter (where not d.renovacao)
  into v_vendas, v_novos
  from public.pedidos d
  where d.situacao = 'confirmado' and privado.dia(d.confirmado_em) between v_inicio and v_fim;

  select coalesce(sum(d.total_centavos), 0) into v_antes
  from public.pedidos d
  where d.situacao = 'confirmado' and privado.dia(d.confirmado_em) between v_inicio - v_dias and v_inicio - 1;

  select jsonb_build_object(
    'total', count(*),
    'ativos', count(*) filter (where t.situacao = 'ativo'),
    'em_teste', count(*) filter (where t.situacao = 'em_teste'),
    'vencem_em_7_dias', count(*) filter (where t.situacao = 'ativo' and t.dias_restantes <= 7),
    'vencidos', count(*) filter (where t.situacao = 'vencido'),
    'teste_encerrado', count(*) filter (where t.situacao = 'teste_encerrado')
  ), count(*) filter (where t.situacao = 'teste_encerrado' and privado.dia(a.teste_fim) between v_inicio and v_fim)
  into v_tvs, v_sem_assinar
  from public.aparelhos a join privado.situacao_aparelhos t on t.aparelho_id = a.id;

  return jsonb_build_object(
    'inicio', v_inicio, 'fim', v_fim,
    'para_confirmar', (
      select jsonb_build_object('pedidos', count(*), 'total_centavos', coalesce(sum(d.total_centavos), 0))
      from public.pedidos d
      where d.situacao = 'aguardando'
        and privado.situacao_do_pedido(d.situacao, d.criado_em, d.avisou_em) = 'aguardando'
    ),
    'saques_para_pagar', (
      select jsonb_build_object('pedidos', count(*), 'total_centavos', coalesce(sum(s.valor_centavos), 0))
      from public.saques s where s.situacao = 'aguardando'
    ),
    'vendas', v_vendas,
    'faturamento_anterior_centavos', v_antes,
    'variacao_pct', case when v_antes > 0 then
      round(((v_vendas ->> 'faturamento_centavos')::numeric / v_antes - 1) * 100) end,
    'aparelhos', v_tvs,
    -- De cada 100 testes que se resolveram no período, quantos viraram assinatura.
    'conversao_pct', case when v_novos + v_sem_assinar > 0 then
      round(100.0 * v_novos / (v_novos + v_sem_assinar)) end,
    'por_dia', (
      select jsonb_agg(jsonb_build_object('dia', g.dia::date, 'vendas', coalesce(d.vendas, 0)) order by g.dia)
      from generate_series(v_inicio::timestamp, v_fim::timestamp, interval '1 day') g (dia)
      left join (
        select privado.dia(x.confirmado_em) as dia, count(*) as vendas from public.pedidos x
        where x.situacao = 'confirmado' group by 1
      ) d on d.dia = g.dia::date
    ),
    'por_plano', (
      select jsonb_agg(jsonb_build_object('plano', p.codigo, 'nome', p.nome,
        'vendas', coalesce(d.vendas, 0), 'total_centavos', coalesce(d.total, 0)) order by coalesce(d.total, 0) desc, p.ordem)
      from public.planos p
      left join (
        select x.plano, count(*) as vendas, sum(x.total_centavos) as total from public.pedidos x
        where x.situacao = 'confirmado' and privado.dia(x.confirmado_em) between v_inicio and v_fim group by 1
      ) d on d.plano = p.codigo
    )
  );
end;
$$;
