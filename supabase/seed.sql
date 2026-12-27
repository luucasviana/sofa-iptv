-- Dados de demonstração, com os mesmos números das telas de design/. Tudo inventado:
-- telefones com DDD 00, e-mails em example.com e nenhum acesso (o README explica como criar).
--
-- As telas são de 03/12/2026, 12:04. O fim deste arquivo fixa o relógio do banco nessa hora,
-- então os painéis não mudam com o passar dos dias. Num banco de verdade, não rode o seed:
-- ele se recusa a entrar onde já existe TV, pedido ou parceiro.
--
-- Um bloco só: ou entra tudo, ou nada.

do $seed$
declare
  c_agora constant timestamptz := '2026-12-03 12:04:00-03';
  c_nomes constant text[] := array['Ana B.', 'Bruno C.', 'Célia D.', 'Davi F.', 'Elisa G.', 'Fábio H.',
    'Gina M.', 'Hugo N.', 'Irene P.', 'João Q.', 'Lia R.', 'Nilo T.', 'Olga V.'];
  v_repasse record;
  v_saque uuid;
begin
  if exists (select 1 from public.aparelhos) or exists (select 1 from public.pedidos)
    or exists (select 1 from public.parceiros) then
    raise exception 'Este banco já tem dados. O seed é só para um banco vazio, de demonstração.';
  end if;

  update public.ajustes set whatsapp_suporte = '00900000100', email_recibos = 'recibos@example.com',
    pix_chave = 'pix@example.com';

  insert into public.parceiros (nome, whatsapp, cupom, desconto_pct, bonus_pct, pix_tipo, pix_chave, criado_em) values
    ('Carlos M.', '00900000201', 'ABC123', 10, 20, 'email', 'carlos@example.com', '2026-09-01 10:00-03'),
    ('Bruna S.', '00900000203', 'BRUNA10', 10, 10, 'email', 'bruna@example.com', '2026-09-08 10:00-03'),
    ('Diego T.', '00900000204', 'DTV22', 0, 10, 'email', 'diego@example.com', '2026-09-15 10:00-03'),
    ('Loja TecTV', '00900000205', 'TECTV', 10, 15, 'email', 'loja@example.com', '2026-10-20 10:00-03');

  -- Pedidos -----------------------------------------------------------------------------

  create temp table s_pedidos (
    numero bigint, criado timestamptz, avisou timestamptz, confirmou timestamptz, codigo text, plano text,
    cupom text, situacao text, renovacao boolean, fone text, preco integer, desconto smallint, bonus smallint
  ) on commit drop;

  -- Os 70 pedidos dos últimos 30 dias: 58 confirmados, 9 cancelados e 3 para confirmar.
  -- Horário de São Paulo; "minutos" é o tempo até a confirmação ou, no pedido aberto, até o aviso.
  insert into s_pedidos
  select v.numero, t.criado,
    case v.situacao when 'confirmado' then t.criado + interval '1 minute'
      when 'aguardando' then t.criado + make_interval(mins => v.minutos) end,
    case v.situacao when 'confirmado' then t.criado + make_interval(mins => v.minutos) end,
    v.codigo, v.plano, v.cupom, v.situacao, v.renovacao, v.fone
  from (values
    (978, '2026-11-04 09:06', 15, null, 'anual', 'ABC123', 'confirmado', false, null),
    (979, '2026-11-05 10:23', 16, null, 'anual', 'ABC123', 'confirmado', false, null),
    (980, '2026-11-05 17:40', 17, null, 'anual', 'BRUNA10', 'confirmado', false, null),
    (981, '2026-11-06 09:57', 18, '9A:AB:BC:CD:DE:E0', 'mensal', null, 'confirmado', false, '6612'),
    (982, '2026-11-06 16:14', null, null, 'anual', 'ABC123', 'cancelado', false, null),
    (983, '2026-11-07 11:31', 20, null, 'anual', 'ABC123', 'confirmado', false, null),
    (984, '2026-11-07 13:48', 21, null, 'anual', 'ABC123', 'confirmado', false, null),
    (985, '2026-11-07 18:05', 22, null, 'anual', 'BRUNA10', 'confirmado', false, null),
    (986, '2026-11-08 11:22', 23, null, 'anual', 'ABC123', 'confirmado', false, null),
    (987, '2026-11-08 15:39', 24, null, 'anual', 'DTV22', 'confirmado', false, null),
    (988, '2026-11-09 10:56', 6, '7A:8B:9C:AD:BE:C0', 'mensal', 'ABC123', 'confirmado', false, '1150'),
    (989, '2026-11-10 11:13', null, null, 'anual', 'ABC123', 'cancelado', false, null),
    (990, '2026-11-10 15:30', null, null, 'mensal', 'BRUNA10', 'cancelado', false, null),
    (991, '2026-11-11 10:47', 9, null, 'anual', 'ABC123', 'confirmado', false, null),
    (992, '2026-11-11 17:04', 10, null, 'vitalicio', 'BRUNA10', 'confirmado', false, null),
    (993, '2026-11-12 09:21', 11, null, 'anual', 'ABC123', 'confirmado', false, null),
    (994, '2026-11-12 14:38', 12, null, 'anual', 'ABC123', 'confirmado', false, null),
    (995, '2026-11-12 19:55', 13, null, 'anual', 'BRUNA10', 'confirmado', false, null),
    (996, '2026-11-13 09:12', 14, null, 'anual', 'ABC123', 'confirmado', false, null),
    (997, '2026-11-13 16:29', 15, null, 'mensal', 'DTV22', 'confirmado', false, null),
    (998, '2026-11-14 11:46', 16, null, 'anual', 'ABC123', 'confirmado', false, null),
    (999, '2026-11-15 09:03', 17, null, 'vitalicio', 'ABC123', 'confirmado', false, null),
    (1000, '2026-11-15 16:20', 18, null, 'mensal', 'BRUNA10', 'confirmado', false, null),
    (1001, '2026-11-16 11:37', 19, null, 'anual', 'ABC123', 'confirmado', false, null),
    (1002, '2026-11-16 12:54', 20, null, 'anual', 'BRUNA10', 'confirmado', false, null),
    (1003, '2026-11-16 16:11', 21, null, 'anual', 'ABC123', 'confirmado', false, null),
    (1004, '2026-11-16 20:28', 22, '3E:4D:5C:6B:7A:89', 'anual', 'ABC123', 'confirmado', false, null),
    (1005, '2026-11-17 09:45', 23, null, 'vitalicio', 'TECTV', 'confirmado', false, null),
    (1006, '2026-11-17 16:02', 24, null, 'anual', null, 'confirmado', true, null),
    (1007, '2026-11-18 11:19', 6, null, 'anual', 'TECTV', 'confirmado', false, null),
    (1008, '2026-11-18 15:36', null, null, 'anual', 'DTV22', 'cancelado', false, null),
    (1009, '2026-11-19 10:53', 8, null, 'vitalicio', 'TECTV', 'confirmado', false, null),
    (1010, '2026-11-19 15:10', 9, null, 'mensal', 'TECTV', 'confirmado', false, null),
    (1011, '2026-11-19 17:27', 10, null, 'mensal', null, 'confirmado', false, null),
    (1012, '2026-11-20 10:44', 11, 'AA:BB:CC:DD:EE:01', 'vitalicio', 'ABC123', 'confirmado', false, null),
    (1013, '2026-11-20 17:01', 12, null, 'anual', null, 'confirmado', true, null),
    (1014, '2026-11-21 09:18', 13, null, 'vitalicio', 'TECTV', 'confirmado', false, null),
    (1015, '2026-11-21 16:35', 14, null, 'vitalicio', 'TECTV', 'confirmado', false, null),
    (1016, '2026-11-22 11:52', 15, '5A:6B:7C:8D:9E:A0', 'anual', 'ABC123', 'confirmado', false, null),
    (1017, '2026-11-23 09:09', 16, null, 'vitalicio', null, 'confirmado', false, null),
    (1018, '2026-11-23 14:26', 17, null, 'anual', null, 'confirmado', false, null),
    (1019, '2026-11-23 19:43', 18, null, 'anual', 'BRUNA10', 'confirmado', false, null),
    (1020, '2026-11-24 09:00', 19, '1E:2D:3C:4B:5A:69', 'mensal', 'ABC123', 'confirmado', false, null),
    (1021, '2026-11-24 16:17', 20, null, 'mensal', null, 'confirmado', true, null),
    (1022, '2026-11-25 11:34', 21, null, 'anual', null, 'confirmado', true, null),
    (1023, '2026-11-25 15:51', null, null, 'anual', 'BRUNA10', 'cancelado', false, null),
    (1024, '2026-11-26 10:08', 23, null, 'anual', 'DTV22', 'confirmado', false, null),
    (1025, '2026-11-26 17:25', 24, null, 'anual', null, 'confirmado', false, null),
    (1026, '2026-11-27 09:42', 6, null, 'mensal', null, 'confirmado', true, null),
    (1027, '2026-11-27 14:59', 7, null, 'anual', null, 'confirmado', false, null),
    (1028, '2026-11-27 19:16', 8, null, 'vitalicio', null, 'confirmado', false, null),
    (1029, '2026-11-28 09:33', 9, null, 'mensal', 'BRUNA10', 'confirmado', false, null),
    (1030, '2026-11-28 16:50', 10, null, 'anual', null, 'confirmado', true, null),
    (1031, '2026-11-29 11:07', 11, null, 'anual', 'DTV22', 'confirmado', false, null),
    (1032, '2026-11-30 09:24', null, '2E:3D:4C:5B:6A:79', 'anual', 'ABC123', 'cancelado', false, null),
    (1033, '2026-11-30 14:41', 13, null, 'mensal', null, 'confirmado', false, null),
    (1034, '2026-11-30 22:31', 9, '8A:9B:AC:BD:CE:D0', 'mensal', null, 'confirmado', true, '4408'),
    (1035, '2026-12-01 08:44', 21, '4A:5B:6C:7D:8E:90', 'mensal', null, 'confirmado', false, '9035'),
    (1036, '2026-12-01 11:20', 11, 'DA:EB:FC:0D:1E:24', 'vitalicio', null, 'confirmado', false, '2179'),
    (1037, '2026-12-01 19:03', 7, '1A:2B:3C:4D:5E:6F', 'anual', 'ABC123', 'confirmado', false, '6604'),
    (1038, '2026-12-01 21:26', null, null, 'vitalicio', 'TECTV', 'cancelado', false, null),
    (1039, '2026-12-02 09:37', null, null, 'anual', null, 'cancelado', false, null),
    (1040, '2026-12-02 18:40', 22, '0A:1B:2C:3D:4E:5F', 'anual', 'BRUNA10', 'confirmado', false, '7718'),
    (1041, '2026-12-02 21:15', 5, 'CA:DB:EC:FD:0E:13', 'vitalicio', 'ABC123', 'confirmado', false, '0263'),
    (1042, '2026-12-02 22:08', null, null, 'anual', 'DTV22', 'cancelado', false, null),
    (1043, '2026-12-03 08:17', 13, 'BA:CB:DC:ED:FE:02', 'mensal', null, 'confirmado', false, '5590'),
    (1044, '2026-12-03 09:58', 5, 'EA:FB:0C:1D:2E:35', 'anual', 'ABC123', 'aguardando', false, '7731'),
    (1045, '2026-12-03 10:12', null, '9A:AB:BC:CD:DE:E0', 'mensal', null, 'aguardando', false, '6612'),
    (1046, '2026-12-03 10:42', 2, '0E:10:20:30:40:5D', 'anual', 'ABC123', 'confirmado', false, '4821'),
    (1047, '2026-12-03 10:51', 2, '6A:7B:8C:9D:AE:B0', 'mensal', null, 'aguardando', false, '1307')
  ) v (numero, criado, minutos, codigo, plano, cupom, situacao, renovacao, fone)
  cross join lateral (select v.criado::timestamp at time zone 'America/Sao_Paulo' as criado) t;

  -- As 7 TVs que renovaram no período tinham um plano Mensal, vencido três dias antes.
  update s_pedidos set codigo = 'C0:DE:00:00:02:' || lpad(upper(to_hex(numero - 978)), 2, '0')
  where renovacao and codigo is null;
  insert into s_pedidos (confirmou, codigo, plano, situacao, renovacao, fone)
  select p.confirmou - interval '33 days', p.codigo, 'mensal', 'confirmado', false, p.fone
  from s_pedidos p where p.renovacao;

  -- Vendas antigas do Carlos, dos dois primeiros repasses. As porcentagens e o preço do Anual
  -- eram outros: bônus de 15% até 17/09 e Anual a R$ 59,00 na promoção de 10 a 20/10.
  insert into s_pedidos (confirmou, plano, cupom, situacao, renovacao, preco, desconto, bonus)
  select '2026-09-08 15:20-03'::timestamptz + make_interval(days => 2 * i),
    case i when 2 then 'vitalicio' else 'anual' end, 'ABC123', 'confirmado', false, null::integer, 10,
    case when i < 5 then 15 else 20 end
  from generate_series(0, 8) i
  union all
  select '2026-10-06 16:10-03'::timestamptz + make_interval(days => i),
    case when i in (0, 1, 2) then 'vitalicio' else 'anual' end, 'ABC123', 'confirmado', false,
    case when i between 4 and 11 then 5900 end, 10, 20
  from generate_series(0, 11) i;

  -- Esta TV entrou pelo Diego, renovou uma vez e venceu em 28/11.
  insert into s_pedidos (confirmou, codigo, plano, cupom, situacao, renovacao, fone) values
    ('2026-09-28 21:30-03', 'FA:0B:1C:2D:3E:46', 'mensal', 'DTV22', 'confirmado', false, '3086'),
    ('2026-10-28 20:50-03', 'FA:0B:1C:2D:3E:46', 'mensal', null, 'confirmado', true, '3086');

  insert into s_pedidos (confirmou, plano, situacao, renovacao)
  -- 62 planos Mensais que já venceram: 25 no mês anterior e 37 antes.
  select '2026-10-05 09:10-03'::timestamptz + interval '27 hours' * i, 'mensal', 'confirmado', false
  from generate_series(0, 24) i
  union all
  select '2026-02-02 11:25-03'::timestamptz + interval '6 days 2 hours' * i, 'mensal', 'confirmado', false
  from generate_series(0, 36) i
  union all
  -- 15 planos Anuais que vencem em até 7 dias.
  select '2025-12-04 13:05-03'::timestamptz + interval '10 hours' * i, 'anual', 'confirmado', false
  from generate_series(0, 14) i
  union all
  -- 22 vendas do mês anterior, fora dos dias de promoção.
  select '2026-10-21 10:35-03'::timestamptz + interval '14 hours' * i,
    case when i % 5 = 1 then 'vitalicio' else 'anual' end, 'confirmado', false
  from generate_series(0, 21) i
  union all
  -- 296 vendas mais antigas, ainda ativas.
  select '2025-12-12 09:40-03'::timestamptz + interval '23 hours 50 minutes' * i,
    case when i % 4 = 3 then 'vitalicio' else 'anual' end, 'confirmado', false
  from generate_series(0, 295) i;

  -- Completa o que ficou em branco: número por ordem de data, código da TV, preço e contato.
  update s_pedidos p set numero = o.numero, criado = p.confirmou - interval '12 minutes',
    avisou = p.confirmou - interval '9 minutes'
  from (
    select ctid as linha, 977 - row_number() over (order by confirmou desc, ctid) + 1 as numero
    from s_pedidos where numero is null
  ) o where p.ctid = o.linha;
  update s_pedidos p set
    codigo = coalesce(p.codigo, 'C0:DE:01:' || regexp_replace(lpad(upper(to_hex(p.numero)), 6, '0'), '(..)(..)(..)', '\1:\2:\3')),
    fone = coalesce(p.fone, lpad((1000 + p.numero * 7 % 9000)::text, 4, '0')),
    preco = coalesce(p.preco, (select l.preco_centavos from public.planos l where l.codigo = p.plano)),
    desconto = coalesce(p.desconto, c.desconto_pct, 0),
    bonus = coalesce(p.bonus, c.bonus_pct, 0)
  from s_pedidos q left join public.parceiros c on c.cupom = q.cupom
  where q.numero = p.numero;

  -- Aparelhos ---------------------------------------------------------------------------

  create temp table s_aparelhos (codigo text primary key, teste_inicio timestamptz, teste_fim timestamptz) on commit drop;

  -- Quem comprou começou o teste cinco dias antes. Quem desistiu do pedido já saiu do teste.
  insert into s_aparelhos
  select p.codigo, min(p.criado) - interval '5 days', min(p.criado) + interval '2 days'
  from s_pedidos p group by p.codigo having bool_or(p.situacao = 'confirmado');
  insert into s_aparelhos
  select p.codigo, f.fim - interval '7 days', f.fim
  from s_pedidos p
  cross join lateral (select least(p.criado + interval '1 day', c_agora - interval '3 hours') as fim) f
  where p.situacao = 'cancelado';
  -- Em teste: 38. Os três primeiros aparecem nas telas.
  insert into s_aparelhos
  select t.codigo, t.inicio, t.inicio + interval '7 days' from (
    values ('EA:FB:0C:1D:2E:35', '2026-12-02 10:05-03'::timestamptz),
      ('3A:4B:5C:6D:7E:80', '2026-11-28 14:30-03'), ('6A:7B:8C:9D:AE:B0', '2026-11-30 19:15-03')
    union all
    select 'C0:DE:03:00:00:' || lpad(upper(to_hex(i)), 2, '0'), c_agora - interval '4 hours 30 minutes' * (i + 1)
    from generate_series(0, 34) i
  ) t (codigo, inicio);
  -- Teste encerrado sem assinar: 135, contando os 9 que desistiram do pedido.
  insert into s_aparelhos
  select t.codigo, t.fim - interval '7 days', t.fim from (
    values ('2A:3B:4C:5D:6E:7F', '2026-11-22 20:20-03'::timestamptz)
    union all
    select 'C0:DE:04:00:00:' || lpad(upper(to_hex(i)), 2, '0'), c_agora - interval '5 hours 30 minutes' * (i + 1)
    from generate_series(0, 124) i
  ) t (codigo, fim);

  -- Só a TV das telas tem uma chave conhecida, 402816. As outras ninguém abre.
  insert into public.aparelhos (codigo, chave_hash, teste_inicio, teste_fim, criado_em)
  select a.codigo, case a.codigo when '0E:10:20:30:40:5D' then h.demonstracao else h.fechada end,
    a.teste_inicio, a.teste_fim, a.teste_inicio
  from s_aparelhos a
  cross join (select extensions.crypt('402816', extensions.gen_salt('bf', 8)) as demonstracao,
    extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf', 8)) as fechada) h;

  insert into public.pedidos (numero, aparelho_id, plano, renovacao, preco_centavos, parceiro_id, cupom,
    desconto_pct, bonus_pct, cliente_nome, cliente_email, cliente_whatsapp,
    situacao, criado_em, avisou_em, confirmado_em, cancelado_em)
  select p.numero, a.id, p.plano, p.renovacao or p.numero = 1045, p.preco, c.id, p.cupom, p.desconto, p.bonus,
    case p.fone when '7731' then 'Marcos A.' when '6612' then 'Joana L.' when '1307' then 'Paulo S.'
      else c_nomes[1 + p.numero % 13] end,
    'cliente' || p.fone || '@example.com', '0090000' || p.fone,
    p.situacao, p.criado, p.avisou, p.confirmou,
    case when p.situacao = 'cancelado' then least(p.criado + interval '1 day', c_agora - interval '2 hours') end
  from s_pedidos p
  join public.aparelhos a on a.codigo = p.codigo
  left join public.parceiros c on c.cupom = p.cupom
  order by p.numero;
  perform setval(pg_get_serial_sequence('public.pedidos', 'numero'), 1047);

  -- Período de cada venda. Quem renova antes de vencer continua do dia em que venceria.
  insert into public.assinaturas (aparelho_id, plano, pedido_numero, inicio, fim)
  select d.aparelho_id, d.plano, d.numero, i.inicio,
    ((i.inicio at time zone 'America/Sao_Paulo') + p.duracao) at time zone 'America/Sao_Paulo'
  from public.pedidos d
  join public.planos p on p.codigo = d.plano
  cross join lateral (
    select greatest(d.confirmado_em, (
      select max(((e.confirmado_em at time zone 'America/Sao_Paulo') + q.duracao) at time zone 'America/Sao_Paulo')
      from public.pedidos e join public.planos q on q.codigo = e.plano
      where e.aparelho_id = d.aparelho_id and e.numero < d.numero and e.situacao = 'confirmado'
    )) as inicio
  ) i
  where d.situacao = 'confirmado';

  update public.aparelhos a set ultimo_acesso = coalesce(
    (select v.acesso from (values
      ('0E:10:20:30:40:5D', c_agora), ('EA:FB:0C:1D:2E:35', '2026-12-03 10:30-03'), ('9A:AB:BC:CD:DE:E0', '2026-12-03 07:55-03'),
      ('CA:DB:EC:FD:0E:13', '2026-12-02 22:40-03'), ('FA:0B:1C:2D:3E:46', '2026-11-28 21:10-03'),
      ('0A:1B:2C:3D:4E:5F', '2026-12-02 20:02-03'), ('3A:4B:5C:6D:7E:80', '2026-12-03 09:12-03'),
      ('7A:8B:9C:AD:BE:C0', '2026-12-02 19:45-03'), ('2A:3B:4C:5D:6E:7F', '2026-11-22 20:15-03'),
      ('BA:CB:DC:ED:FE:02', '2026-12-03 08:20-03')
    ) v (codigo, acesso) where v.codigo = a.codigo),
    least(
      coalesce((select max(coalesce(s.fim, c_agora)) from public.assinaturas s where s.aparelho_id = a.id), a.teste_fim),
      c_agora - make_interval(mins => 45 + ascii(right(a.codigo, 1)) * 31 + ascii(substr(a.codigo, 16, 1)) * 7)
    )
  );

  -- Saques ------------------------------------------------------------------------------
  -- Cada repasse leva as vendas já liberadas naquele dia, como em pedir_saque().

  for v_repasse in
    select v.*, c.id as parceiro_id, c.pix_tipo, c.pix_chave from (values
      ('ABC123', '2026-10-06 09:10-03'::timestamptz, '2026-10-06 14:20-03'::timestamptz),
      ('DTV22', '2026-10-20 09:30-03', '2026-10-20 15:00-03'),
      ('ABC123', '2026-11-03 08:50-03', '2026-11-03 13:40-03'),
      ('ABC123', '2026-11-25 09:05-03', '2026-11-25 16:10-03'),
      ('BRUNA10', '2026-11-25 10:15-03', '2026-11-25 16:15-03'),
      ('DTV22', '2026-11-25 11:00-03', '2026-11-25 16:20-03'),
      ('TECTV', '2026-12-01 09:40-03', '2026-12-01 14:30-03'),
      ('ABC123', '2026-12-03 11:32-03', null)
    ) v (cupom, pedido, pago) join public.parceiros c on c.cupom = v.cupom order by v.pedido
  loop
    insert into public.saques (parceiro_id, valor_centavos, vendas, pix_tipo, pix_chave, situacao, pedido_em, pago_em)
    select v_repasse.parceiro_id, sum(d.bonus_centavos), count(*), v_repasse.pix_tipo, v_repasse.pix_chave,
      case when v_repasse.pago is null then 'aguardando' else 'pago' end, v_repasse.pedido, v_repasse.pago
    from public.pedidos d
    where d.parceiro_id = v_repasse.parceiro_id and d.saque_id is null and d.libera_em <= privado.dia(v_repasse.pedido)
    returning id into v_saque;
    update public.pedidos d set saque_id = v_saque
    where d.parceiro_id = v_repasse.parceiro_id and d.saque_id is null and d.libera_em <= privado.dia(v_repasse.pedido);
  end loop;

  -- Interessados ------------------------------------------------------------------------

  insert into public.interessados (nome, whatsapp, divulga, situacao, parceiro_id, criado_em)
  select v.nome, v.whatsapp, v.divulga, v.situacao, c.id, v.criado::timestamptz
  from (values
    ('Rafael Almeida', '00900000101', 'vendo_listas', 'novo', null, '2026-12-03 09:14-03'),
    ('Juliana Prado', '00900000102', 'redes_sociais', 'novo', null, '2026-12-03 08:02-03'),
    ('Marcos Vinícius Lima', '00900000103', 'instalo_tvs', 'novo', null, '2026-12-02 21:40-03'),
    ('Tatiane Rocha', '00900000104', 'loja', 'em_conversa', null, '2026-12-01 15:20-03'),
    ('Eduardo Lopes', '00900000105', 'vendo_listas', 'em_conversa', null, '2026-11-30 11:05-03'),
    ('Otávio Reis', '00900000106', 'outro', 'descartado', null, '2026-11-19 17:30-03'),
    ('Carlos M.', '00900000201', 'vendo_listas', 'virou_parceiro', 'ABC123', '2026-11-05 10:00-03'),
    ('Bruna S.', '00900000203', 'redes_sociais', 'virou_parceiro', 'BRUNA10', '2026-11-06 10:00-03'),
    ('Diego T.', '00900000204', 'instalo_tvs', 'virou_parceiro', 'DTV22', '2026-11-07 10:00-03'),
    ('Loja TecTV', '00900000205', 'loja', 'virou_parceiro', 'TECTV', '2026-11-08 10:00-03')
  ) v (nome, whatsapp, divulga, situacao, cupom, criado)
  left join public.parceiros c on c.cupom = v.cupom;

  update privado.relogio set fixado_em = c_agora;
end;
$seed$;
