-- Regras que valem por baixo de tudo, e as peças internas que as funções públicas usam.

-- Travas nas tabelas ---------------------------------------------------------------

create function privado.travar_teste_unico() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.teste_inicio is not null
    and (new.teste_inicio, new.teste_fim) is distinct from (old.teste_inicio, old.teste_fim) then
    raise exception 'O teste grátis desta TV já começou e não reinicia.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger aparelhos_teste_unico before update of teste_inicio, teste_fim on public.aparelhos
  for each row execute function privado.travar_teste_unico();

create function privado.travar_cupom_primeira_compra() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.cupom is not null and new.situacao <> 'cancelado' and exists (
    select 1 from public.pedidos p
    where p.aparelho_id = new.aparelho_id and p.situacao = 'confirmado' and p.numero <> new.numero
  ) then
    raise exception 'O cupom vale só na primeira compra de cada TV.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger pedidos_cupom_primeira_compra before insert or update of situacao, cupom on public.pedidos
  for each row execute function privado.travar_cupom_primeira_compra();

-- O que foi combinado no pedido não muda depois, nem por engano numa função nova.
create function privado.travar_valores_do_pedido() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (new.aparelho_id, new.plano, new.preco_centavos, new.parceiro_id, new.cupom, new.desconto_pct, new.bonus_pct)
    is distinct from
    (old.aparelho_id, old.plano, old.preco_centavos, old.parceiro_id, old.cupom, old.desconto_pct, old.bonus_pct) then
    raise exception 'Os valores de um pedido já feito não mudam.' using errcode = 'P0001';
  end if;
  if old.situacao <> 'aguardando' and new.situacao <> old.situacao then
    raise exception 'Pedido confirmado ou cancelado não volta atrás.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger pedidos_valores_fixos before update on public.pedidos
  for each row execute function privado.travar_valores_do_pedido();

-- Quem está pedindo ------------------------------------------------------------------

create function privado.eh_dono() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.donos d where d.usuario_id = (select auth.uid()));
$$;

create function privado.exigir_dono() returns void
language plpgsql stable set search_path = ''
as $$
begin
  if not privado.eh_dono() then
    raise exception 'Só o dono pode fazer isso.' using errcode = '42501';
  end if;
end;
$$;

-- Confere código e chave da TV. Devolve o erro em vez de estourar: um erro desfaria a
-- transação e, com ela, a contagem de tentativas.
-- Cinco chaves erradas travam o código por até 15 minutos. Acertar não zera a conta:
-- a TV consulta com a chave certa o tempo todo e zeraria para quem está adivinhando.
create function privado.conferir_tv(p_codigo text, p_chave text, out aparelho uuid, out erro text)
language plpgsql set search_path = ''
as $$
declare
  v public.aparelhos;
begin
  -- A trava da linha faz tentativas simultâneas entrarem em fila.
  select * into v from public.aparelhos a where a.codigo = upper(btrim(p_codigo)) for update;
  if not found then
    erro := 'codigo_ou_chave';
  elsif privado.quantas_tentativas('chave', v.codigo, interval '15 minutes') >= 5 then
    erro := 'muitas_tentativas';
  elsif p_chave is null or extensions.crypt(p_chave, v.chave_hash) <> v.chave_hash then
    perform privado.contar_tentativa('chave', v.codigo, interval '15 minutes');
    erro := 'codigo_ou_chave';
  else
    aparelho := v.id;
  end if;
end;
$$;

-- Celular brasileiro só com números, sem o 55. Vazio se não parecer um.
create function privado.celular(p_texto text) returns text
language sql immutable set search_path = ''
as $$
  select substring(regexp_replace(p_texto, '\D', '', 'g') from '^(?:55(?=\d{10,11}$))?(\d{10,11})$');
$$;

-- Plano e pedido ------------------------------------------------------------------------

-- Situação de cada TV. Quem chama só enxerga o que as regras de acesso deixam.
create view privado.situacao_aparelhos with (security_invoker = true) as
select
  a.id as aparelho_id,
  case
    when s.plano is not null and (s.fim is null or s.fim > g.agora) then 'ativo'
    when s.plano is not null then 'vencido'
    when a.teste_fim > g.agora then 'em_teste'
    when a.teste_fim is not null then 'teste_encerrado'
    else 'novo'
  end as situacao,
  s.plano,
  coalesce(s.inicio_atual, s.inicio) as inicio,
  s.fim,
  -- Dias no calendário de São Paulo. Vazio para vitalício e para TV sem teste.
  privado.dia(case when s.plano is not null then s.fim else a.teste_fim end) - privado.dia(g.agora)
    as dias_restantes
from public.aparelhos a
cross join (select privado.agora() as agora) g
left join lateral (
  select u.plano, u.inicio, u.fim, (
    -- Quem renova antes de vencer tem períodos emendados: "começou em" é o do período em uso.
    select min(e.inicio) from public.assinaturas e
    where e.aparelho_id = a.id and (e.fim is null or e.fim > g.agora)
  ) as inicio_atual
  from public.assinaturas u
  where u.aparelho_id = a.id
  order by u.fim desc nulls first
  limit 1
) s on true;

-- Período que uma compra daria agora. Quem renova antes de vencer não perde dias.
create function privado.proximo_periodo(p_aparelho uuid, p_plano text, out inicio timestamptz, out fim timestamptz)
language sql stable set search_path = ''
as $$
  select i.inicio, ((i.inicio at time zone 'America/Sao_Paulo') + i.duracao) at time zone 'America/Sao_Paulo'
  from (
    select p.duracao, case
      when p.duracao is null then privado.agora()
      else greatest(privado.agora(), (select max(s.fim) from public.assinaturas s where s.aparelho_id = p_aparelho))
    end as inicio
    from public.planos p where p.codigo = p_plano
  ) i;
$$;

-- Pedido sem aviso de pagamento conta como cancelado depois do prazo de Ajustes, sem
-- precisar de tarefa agendada. Se o cliente avisar ou o Pix aparecer, ele volta a valer.
create function privado.situacao_do_pedido(p_situacao text, p_criado timestamptz, p_avisou timestamptz)
returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when p_situacao = 'aguardando' and p_avisou is null
      and p_criado + make_interval(hours => (select j.cancelar_apos_horas from public.ajustes j)) <= privado.agora()
    then 'cancelado'
    else p_situacao
  end;
$$;

-- Procura um cupom ativo. Quem erra demais, vindo do mesmo lugar, para de receber resposta.
create function privado.buscar_cupom(p_cupom text, out parceiro public.parceiros, out erro text)
language plpgsql set search_path = ''
as $$
declare
  v_origem text := privado.origem();
begin
  if privado.quantas_tentativas('cupom', v_origem, interval '10 minutes') >= 30 then
    erro := 'muitas_tentativas';
    return;
  end if;
  select * into parceiro from public.parceiros c where c.cupom = upper(btrim(p_cupom)) and c.cupom_ativo;
  if not found then
    perform privado.contar_tentativa('cupom', v_origem, interval '10 minutes');
    erro := 'cupom_invalido';
  end if;
end;
$$;

-- A conta do pedido, usada para mostrar o total e para gravar.
create function privado.montar_compra(
  p_aparelho uuid, p_plano text, p_cupom text,
  out erro text, out plano public.planos, out parceiro public.parceiros,
  out renovacao boolean, out desconto_centavos integer, out total_centavos integer, out valido_ate timestamptz
)
language plpgsql set search_path = ''
as $$
declare
  v_cupom record;
begin
  select * into plano from public.planos p where p.codigo = p_plano and p.a_venda;
  if not found then
    erro := 'plano_indisponivel';
    return;
  end if;
  if exists (select 1 from public.assinaturas s where s.aparelho_id = p_aparelho and s.fim is null) then
    erro := 'ja_vitalicio';
    return;
  end if;
  renovacao := exists (select 1 from public.assinaturas s where s.aparelho_id = p_aparelho);

  if btrim(coalesce(p_cupom, '')) <> '' then
    if exists (select 1 from public.pedidos d where d.aparelho_id = p_aparelho and d.situacao = 'confirmado') then
      erro := 'cupom_so_na_primeira_compra';
      return;
    end if;
    select * into v_cupom from privado.buscar_cupom(p_cupom);
    if v_cupom.erro is not null then
      erro := v_cupom.erro;
      return;
    end if;
    parceiro := v_cupom.parceiro;
  end if;

  desconto_centavos := round(plano.preco_centavos * coalesce(parceiro.desconto_pct, 0) / 100.0);
  total_centavos := plano.preco_centavos - desconto_centavos;
  valido_ate := (privado.proximo_periodo(p_aparelho, p_plano)).fim;
end;
$$;
