-- O que a TV e o site fazem sem login. O visitante não alcança tabela nenhuma: só estas
-- funções, que conferem código e chave da TV. Todas respondem {"ok": true, ...} ou
-- {"ok": false, "erro": "..."}, sem estourar, para a contagem de tentativas ficar gravada.

create function privado.recusa(p_erro text) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('ok', false, 'erro', p_erro);
$$;

create function privado.resumo_tv(p_aparelho uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'ok', true,
    'codigo', a.codigo,
    'situacao', s.situacao,
    'dias_restantes', s.dias_restantes,
    'avisar_fim', s.situacao = 'em_teste' and s.dias_restantes <= j.aviso_dias,
    'teste', case when a.teste_inicio is not null then
      jsonb_build_object('inicio', a.teste_inicio, 'fim', a.teste_fim) end,
    -- As três respostas de "Restaurar plano".
    'assinatura', jsonb_build_object(
      'situacao', case s.situacao when 'ativo' then 'ativa' when 'vencido' then 'vencida' else 'nunca' end,
      'plano', s.plano, 'nome', p.nome, 'inicio', s.inicio, 'fim', s.fim
    ),
    'lista', case when l.aparelho_id is not null then
      jsonb_build_object('tipo', l.tipo, 'enviada_em', l.enviada_em, 'carregada_em', l.carregada_em) end
  )
  from public.aparelhos a
  join privado.situacao_aparelhos s on s.aparelho_id = a.id
  cross join public.ajustes j
  left join public.planos p on p.codigo = s.plano
  left join public.listas l on l.aparelho_id = a.id
  where a.id = p_aparelho;
$$;

-- A TV chama ao abrir. Na primeira vez, cadastra. O app precisa gerar sempre o mesmo código
-- e a mesma chave no mesmo aparelho: é isso que devolve plano e lista depois de reinstalar.
create function public.abrir_app(p_codigo text, p_chave text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_codigo text := upper(btrim(p_codigo));
  v_tv record;
begin
  if v_codigo is null or v_codigo !~ '^([0-9A-F]{2}:){5}[0-9A-F]{2}$' or p_chave is null or p_chave !~ '^\d{6}$' then
    return privado.recusa('codigo_ou_chave');
  end if;

  if not exists (select 1 from public.aparelhos a where a.codigo = v_codigo) then
    if privado.contar_tentativa('tv_nova', 'todas', interval '1 hour') > 500 then
      return privado.recusa('muitas_tentativas');
    end if;
    insert into public.aparelhos (codigo, chave_hash, criado_em)
    values (v_codigo, extensions.crypt(p_chave, extensions.gen_salt('bf', 8)), privado.agora())
    on conflict (codigo) do nothing;
  end if;

  select * into v_tv from privado.conferir_tv(v_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  update public.aparelhos set ultimo_acesso = privado.agora() where id = v_tv.aparelho;
  return privado.resumo_tv(v_tv.aparelho);
end;
$$;

-- Situação da TV: a página do celular confere o código, e a TV espera a liberação.
create function public.situacao_tv(p_codigo text, p_chave text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
begin
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  return privado.resumo_tv(v_tv.aparelho);
end;
$$;

create function public.salvar_lista(
  p_codigo text, p_chave text, p_tipo text, p_dados_cifrados text, p_chave_versao integer
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
begin
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  begin
    insert into public.listas as l (aparelho_id, tipo, dados_cifrados, chave_versao, enviada_em)
    values (v_tv.aparelho, p_tipo, p_dados_cifrados, p_chave_versao, privado.agora())
    on conflict (aparelho_id) do update set
      tipo = excluded.tipo, dados_cifrados = excluded.dados_cifrados,
      chave_versao = excluded.chave_versao, enviada_em = excluded.enviada_em, carregada_em = null;
  exception when check_violation or not_null_violation or numeric_value_out_of_range then
    return privado.recusa('lista_invalida');
  end;
  return privado.resumo_tv(v_tv.aparelho);
end;
$$;

-- Devolve o texto cifrado. Só o servidor tem a chave para abrir.
create function public.ler_lista(p_codigo text, p_chave text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
  v public.listas;
begin
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  select * into v from public.listas l where l.aparelho_id = v_tv.aparelho;
  if not found then
    return privado.recusa('sem_lista');
  end if;
  return jsonb_build_object('ok', true, 'tipo', v.tipo, 'dados_cifrados', v.dados_cifrados,
    'chave_versao', v.chave_versao, 'enviada_em', v.enviada_em, 'carregada_em', v.carregada_em);
end;
$$;

-- A TV avisa que a lista carregou. A primeira vez começa o teste grátis; as outras, não.
create function public.lista_carregada(p_codigo text, p_chave text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
begin
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  update public.listas set carregada_em = privado.agora() where aparelho_id = v_tv.aparelho;
  if not found then
    return privado.recusa('sem_lista');
  end if;
  update public.aparelhos a set
    teste_inicio = privado.agora(),
    teste_fim = privado.agora() + make_interval(days => j.teste_dias)
  from public.ajustes j
  where a.id = v_tv.aparelho and a.teste_inicio is null and j.teste_ligado;
  return privado.resumo_tv(v_tv.aparelho);
end;
$$;

-- Planos à venda e o que mais a TV e o site mostram para todo mundo.
create function public.ofertas() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'ok', true,
    'planos', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'codigo', p.codigo, 'nome', p.nome, 'preco_centavos', p.preco_centavos,
        'por_mes_centavos', case when p.codigo = 'anual' then round(p.preco_centavos / 12.0)::integer end,
        'destaque', p.codigo = j.plano_destaque
      ) order by p.ordem), '[]'::jsonb)
      from public.planos p where p.a_venda
    ),
    'teste_dias', case when j.teste_ligado then j.teste_dias end,
    'whatsapp_suporte', j.whatsapp_suporte,
    'pagina_assinatura', j.pagina_assinatura
  )
  from public.ajustes j;
$$;

-- Página /c/CUPOM: de quem é a indicação e quanto desconto dá.
create function public.ver_cupom(p_cupom text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v record;
begin
  select (b.parceiro).nome, (b.parceiro).cupom, (b.parceiro).desconto_pct, b.erro
    into v from privado.buscar_cupom(p_cupom) b;
  if v.erro is not null then
    return privado.recusa(v.erro);
  end if;
  return jsonb_build_object('ok', true, 'cupom', v.cupom, 'parceiro', v.nome, 'desconto_pct', v.desconto_pct);
end;
$$;

-- O total antes de pagar, com o cupom conferido para esta TV.
create function public.calcular_compra(p_codigo text, p_chave text, p_plano text, p_cupom text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
  v record;
begin
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  select * into v from privado.montar_compra(v_tv.aparelho, p_plano, p_cupom);
  if v.erro is not null then
    return privado.recusa(v.erro);
  end if;
  return jsonb_build_object('ok', true,
    'plano', (v.plano).codigo, 'nome', (v.plano).nome, 'renovacao', v.renovacao,
    'preco_centavos', (v.plano).preco_centavos,
    'cupom', (v.parceiro).cupom, 'desconto_pct', coalesce((v.parceiro).desconto_pct, 0),
    'desconto_centavos', v.desconto_centavos, 'total_centavos', v.total_centavos,
    'valido_ate', v.valido_ate);
end;
$$;

create function privado.pedido_do_cliente(p_numero bigint) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object('ok', true,
    'numero', d.numero,
    'situacao', privado.situacao_do_pedido(d.situacao, d.criado_em, d.avisou_em),
    'plano', d.plano, 'nome', p.nome, 'codigo', a.codigo,
    'preco_centavos', d.preco_centavos, 'cupom', d.cupom, 'desconto_pct', d.desconto_pct,
    'desconto_centavos', d.desconto_centavos, 'total_centavos', d.total_centavos,
    'criado_em', d.criado_em, 'avisou_em', d.avisou_em, 'confirmado_em', d.confirmado_em,
    'valido_ate', s.fim,
    'pix', jsonb_build_object('chave', j.pix_chave, 'nome', j.pix_nome, 'identificador', 'SOFA' || d.numero)
  )
  from public.pedidos d
  join public.planos p on p.codigo = d.plano
  join public.aparelhos a on a.id = d.aparelho_id
  cross join public.ajustes j
  left join public.assinaturas s on s.pedido_numero = d.numero
  where d.numero = p_numero;
$$;

create function public.criar_pedido(
  p_codigo text, p_chave text, p_plano text,
  p_nome text, p_email text, p_whatsapp text, p_cupom text default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
  v record;
  v_aberto public.pedidos;
  v_nome text := btrim(p_nome);
  v_email text := lower(btrim(p_email));
  v_whatsapp text := privado.celular(p_whatsapp);
  v_numero bigint;
begin
  -- Trava a TV até o fim: dois toques em "Pagar" entram em fila.
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  if v_nome is null or length(v_nome) not between 2 and 80 then
    return privado.recusa('nome_invalido');
  elsif v_email is null or length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    return privado.recusa('email_invalido');
  elsif v_whatsapp is null then
    return privado.recusa('whatsapp_invalido');
  end if;

  select * into v from privado.montar_compra(v_tv.aparelho, p_plano, p_cupom);
  if v.erro is not null then
    return privado.recusa(v.erro);
  end if;

  select * into v_aberto from public.pedidos d
  where d.aparelho_id = v_tv.aparelho and d.situacao = 'aguardando' for update;
  if found then
    if v_aberto.avisou_em is not null then
      -- O cliente já disse que pagou: trocar agora perderia esse pagamento de vista.
      return privado.recusa('pedido_em_conferencia') || jsonb_build_object('numero', v_aberto.numero);
    end if;
    if v_aberto.plano = p_plano and v_aberto.total_centavos = v.total_centavos
      and v_aberto.parceiro_id is not distinct from (v.parceiro).id
      and privado.situacao_do_pedido(v_aberto.situacao, v_aberto.criado_em, null) = 'aguardando' then
      update public.pedidos set cliente_nome = v_nome, cliente_email = v_email, cliente_whatsapp = v_whatsapp
      where numero = v_aberto.numero;
      return privado.pedido_do_cliente(v_aberto.numero);
    end if;
  end if;

  if privado.contar_tentativa('pedido', v_tv.aparelho::text, interval '1 day') > 20 then
    return privado.recusa('muitas_tentativas');
  end if;
  update public.pedidos set situacao = 'cancelado', cancelado_em = privado.agora()
  where numero = v_aberto.numero;

  insert into public.pedidos (
    aparelho_id, plano, renovacao, preco_centavos, parceiro_id, cupom, desconto_pct, bonus_pct,
    cliente_nome, cliente_email, cliente_whatsapp, criado_em
  ) values (
    v_tv.aparelho, p_plano, v.renovacao, (v.plano).preco_centavos,
    (v.parceiro).id, (v.parceiro).cupom,
    coalesce((v.parceiro).desconto_pct, 0), coalesce((v.parceiro).bonus_pct, 0),
    v_nome, v_email, v_whatsapp, privado.agora()
  ) returning numero into v_numero;
  return privado.pedido_do_cliente(v_numero);
end;
$$;

-- Sem número, devolve o pedido mais recente da TV.
create function public.ver_pedido(p_codigo text, p_chave text, p_numero bigint default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
  v_numero bigint;
begin
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  select d.numero into v_numero from public.pedidos d
  where d.aparelho_id = v_tv.aparelho and (p_numero is null or d.numero = p_numero)
  order by d.criado_em desc, d.numero desc limit 1;
  if not found then
    return privado.recusa('pedido_nao_encontrado');
  end if;
  return privado.pedido_do_cliente(v_numero);
end;
$$;

-- "Já fiz o Pix". Tocar de novo não muda a hora do primeiro aviso.
create function public.avisar_pagamento(p_codigo text, p_chave text, p_numero bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_tv record;
  v public.pedidos;
begin
  select * into v_tv from privado.conferir_tv(p_codigo, p_chave);
  if v_tv.erro is not null then
    return privado.recusa(v_tv.erro);
  end if;
  select * into v from public.pedidos d
  where d.numero = p_numero and d.aparelho_id = v_tv.aparelho for update;
  if not found then
    return privado.recusa('pedido_nao_encontrado');
  elsif v.situacao = 'cancelado' then
    return privado.recusa('pedido_cancelado');
  end if;
  update public.pedidos set avisou_em = privado.agora()
  where numero = p_numero and situacao = 'aguardando' and avisou_em is null;
  return privado.pedido_do_cliente(p_numero);
end;
$$;

-- Formulário "Quero ser parceiro". Uma linha por WhatsApp; repetir responde igual, sem
-- contar que o número já estava lá.
create function public.quero_ser_parceiro(p_nome text, p_whatsapp text, p_divulga text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_nome text := btrim(p_nome);
  v_whatsapp text := privado.celular(p_whatsapp);
begin
  if v_nome is null or length(v_nome) not between 2 and 80 then
    return privado.recusa('nome_invalido');
  elsif v_whatsapp is null then
    return privado.recusa('whatsapp_invalido');
  elsif p_divulga is null or p_divulga not in ('vendo_listas', 'instalo_tvs', 'redes_sociais', 'loja', 'outro') then
    return privado.recusa('divulga_invalido');
  elsif privado.contar_tentativa('interessado', 'todos', interval '1 hour') > 30 then
    return privado.recusa('muitas_tentativas');
  end if;
  insert into public.interessados (nome, whatsapp, divulga, criado_em)
  values (v_nome, v_whatsapp, p_divulga, privado.agora())
  on conflict (whatsapp) do nothing;
  return jsonb_build_object('ok', true);
end;
$$;

-- Convite do parceiro -------------------------------------------------------------------

create function privado.abrir_convite(p_convite text, out convite public.convites, out erro text)
language plpgsql set search_path = ''
as $$
declare
  v_origem text := privado.origem();
begin
  if privado.quantas_tentativas('convite', v_origem, interval '1 hour') >= 30 then
    erro := 'muitas_tentativas';
    return;
  end if;
  select * into convite from public.convites c
  where c.codigo_hash = encode(sha256(convert_to(p_convite, 'UTF8')), 'hex') for update;
  if not found then
    perform privado.contar_tentativa('convite', v_origem, interval '1 hour');
    erro := 'convite_invalido';
  elsif convite.usado_em is not null then
    erro := 'convite_usado';
  elsif convite.expira_em <= privado.agora() then
    erro := 'convite_vencido';
  end if;
end;
$$;

create function public.ver_convite(p_convite text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v record;
begin
  select * into v from privado.abrir_convite(p_convite);
  if v.erro is not null then
    return privado.recusa(v.erro);
  end if;
  return (
    select jsonb_build_object('ok', true, 'nome', c.nome, 'whatsapp', c.whatsapp, 'cupom', c.cupom,
      'desconto_pct', c.desconto_pct, 'bonus_pct', c.bonus_pct, 'ja_tem_acesso', c.usuario_id is not null)
    from public.parceiros c where c.id = (v.convite).parceiro_id
  );
end;
$$;

-- Só o servidor chama (service_role), logo depois de criar o usuário no Supabase Auth.
-- Parceiro que já tinha acesso (esqueceu a senha): p_usuario vai vazio, e a resposta traz o
-- usuário que deve receber a senha nova.
create function public.aceitar_convite(p_convite text, p_usuario uuid default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v record;
  v_usuario uuid;
begin
  select * into v from privado.abrir_convite(p_convite);
  if v.erro is not null then
    return privado.recusa(v.erro);
  end if;
  select c.usuario_id into v_usuario from public.parceiros c where c.id = (v.convite).parceiro_id for update;
  if v_usuario is null then
    if p_usuario is null then
      return privado.recusa('falta_usuario');
    elsif exists (select 1 from public.donos d where d.usuario_id = p_usuario)
      or exists (select 1 from public.parceiros c where c.usuario_id = p_usuario) then
      return privado.recusa('usuario_em_uso');
    end if;
    update public.parceiros set usuario_id = p_usuario where id = (v.convite).parceiro_id;
    v_usuario := p_usuario;
  elsif p_usuario is not null and p_usuario <> v_usuario then
    return privado.recusa('usuario_em_uso');
  end if;
  update public.convites set usado_em = privado.agora() where id = (v.convite).id;
  return jsonb_build_object('ok', true, 'usuario_id', v_usuario);
end;
$$;
