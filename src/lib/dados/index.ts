"use client";

// Única porta das telas para os dados: uma função por operação, com o nome da função do banco.
// Hoje cada uma fala com o Postgres da demonstração, que roda no navegador de quem visita. Para ligar
// um Supabase de verdade, troque o miolo deste arquivo por supabase.rpc() e supabase.from(); as telas
// não mudam. Toda recusa vira uma Recusa, com a frase pronta.
import { Recusa, traduzir } from "@/lib/dados/recusas";
import type * as T from "@/lib/dados/tipos";
import { avisarMudanca, executar } from "@/lib/demonstracao/banco";
import { cifrar, decifrar } from "@/lib/demonstracao/cifra";
import { guardar, lerMemoria } from "@/lib/demonstracao/memoria";
import type { Papel } from "@/lib/demonstracao/mensagens";

export { Recusa } from "@/lib/dados/recusas";
export type * from "@/lib/dados/tipos";

// Como cada pedido chega ao banco ------------------------------------------------------

async function rodar<R>(papel: Papel, sql: string, valores: unknown[] = []) {
  const usuario = papel === "authenticated" ? lerMemoria().usuario : null;
  if (papel === "authenticated" && !usuario) throw new Recusa("sem_acesso");
  try {
    return await executar<R>({ papel, usuario, sql, valores });
  } catch (erro) {
    throw traduzir(erro);
  }
}

/** Função do banco que o visitante chama. Ela responde {ok: false, erro} em vez de estourar. */
async function pedir<R>(funcao: string, ...valores: unknown[]): Promise<R> {
  const lugares = valores.map((_, i) => `$${i + 1}`).join(", ");
  const [linha] = await rodar<{ r: { ok: boolean; erro: string; numero?: number } }>(
    "anon",
    `select public.${funcao}(${lugares}) as r`,
    valores,
  );
  if (!linha?.r.ok) throw new Recusa(linha?.r.erro ?? "", undefined, linha?.r.numero);
  return linha.r as R;
}

/** Função dos painéis, com o usuário que entrou. */
async function chamar<R>(funcao: string, ...valores: unknown[]): Promise<R> {
  const lugares = valores.map((_, i) => `$${i + 1}`).join(", ");
  const [linha] = await rodar<{ r: R }>(
    "authenticated",
    `select to_jsonb(public.${funcao}(${lugares})) as r`,
    valores,
  );
  return linha?.r as R;
}

/** Linhas de uma consulta, com data em texto ISO, como a API do Supabase entrega. */
async function listar<R>(consulta: string, valores: unknown[] = []): Promise<R[]> {
  const [linha] = await rodar<{ r: R[] }>(
    "authenticated",
    `select coalesce(jsonb_agg(to_jsonb(t)), '[]') as r from (${consulta}) t`,
    valores,
  );
  return linha?.r ?? [];
}

async function mudando<R>(operacao: Promise<R>): Promise<R> {
  const resultado = await operacao;
  avisarMudanca();
  return resultado;
}

// TV e site -----------------------------------------------------------------------------

export async function ofertas() {
  const resposta = await pedir<T.Ofertas & { ok: true }>("ofertas");
  // A página do site mostra esta cópia, para não precisar abrir o banco.
  guardar({ ofertas: resposta as unknown as ReturnType<typeof lerMemoria>["ofertas"] });
  return resposta as T.Ofertas;
}

/** O app da TV chama isto ao abrir. Aqui, quem faz o papel da TV é a página /tv. */
export const abrir_app = (tv: T.Tv) =>
  mudando(pedir<T.ResumoDaTv>("abrir_app", tv.codigo, tv.chave));

export const situacao_tv = (tv: T.Tv) => pedir<T.ResumoDaTv>("situacao_tv", tv.codigo, tv.chave);

export const lista_carregada = (tv: T.Tv) =>
  mudando(pedir<T.ResumoDaTv>("lista_carregada", tv.codigo, tv.chave));

export async function salvar_lista(tv: T.Tv, lista: T.Lista) {
  const { tipo, ...dados } = lista;
  const cifrados = await cifrar(JSON.stringify(dados));
  return mudando(pedir<T.ResumoDaTv>("salvar_lista", tv.codigo, tv.chave, tipo, cifrados, 1));
}

export async function ler_lista(tv: T.Tv): Promise<T.Lista> {
  const guardada = await pedir<{ tipo: T.TipoDeLista; dados_cifrados: string }>(
    "ler_lista",
    tv.codigo,
    tv.chave,
  );
  return { tipo: guardada.tipo, ...JSON.parse(await decifrar(guardada.dados_cifrados)) };
}

export const ver_cupom = (cupom: string) => pedir<T.Cupom>("ver_cupom", cupom);

export const calcular_compra = (tv: T.Tv, plano: T.Plano, cupom: string | null) =>
  pedir<T.Compra>("calcular_compra", tv.codigo, tv.chave, plano, cupom);

export const criar_pedido = (tv: T.Tv, plano: T.Plano, quem: T.Comprador, cupom: string | null) =>
  mudando(
    pedir<T.PedidoDoCliente>(
      "criar_pedido",
      tv.codigo,
      tv.chave,
      plano,
      quem.nome,
      quem.email,
      quem.whatsapp,
      cupom,
    ),
  );

export const ver_pedido = (tv: T.Tv, numero: number | null = null) =>
  pedir<T.PedidoDoCliente>("ver_pedido", tv.codigo, tv.chave, numero);

export const avisar_pagamento = (tv: T.Tv, numero: number) =>
  mudando(pedir<T.PedidoDoCliente>("avisar_pagamento", tv.codigo, tv.chave, numero));

export const quero_ser_parceiro = (nome: string, whatsapp: string, divulga: T.Divulga) =>
  mudando(pedir<object>("quero_ser_parceiro", nome, whatsapp, divulga));

// Entrada nos painéis --------------------------------------------------------------------

export const ver_convite = (convite: string) => pedir<T.Convite>("ver_convite", convite);

const sua_senha = "extensions.crypt($2, u.encrypted_password) = u.encrypted_password";

/** Cria o acesso e usa o convite. Com servidor, é ele quem faz estes passos, com a chave secreta. */
export async function aceitar_convite(convite: string, senha: string) {
  const { whatsapp } = await ver_convite(convite);
  const celular = `55${whatsapp}`;
  await rodar(
    "migrador",
    `insert into auth.users as u (phone, encrypted_password)
     values ($1, extensions.crypt($2, extensions.gen_salt('bf', 8)))
     on conflict (phone) do nothing`,
    [celular, senha],
  );
  const [usuario] = await rodar<{ id: string }>(
    "migrador",
    "select id from auth.users where phone = $1",
    [celular],
  );
  const [linha] = await rodar<{ r: { ok: boolean; erro: string; usuario_id: string } }>(
    "service_role",
    "select public.aceitar_convite($1, $2) as r",
    [convite, usuario?.id],
  );
  if (!linha?.r.ok) throw new Recusa(linha?.r.erro ?? "");
  // Quem já tinha acesso e esqueceu a senha fica com a nova.
  await rodar(
    "migrador",
    "update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf', 8)) where id = $1",
    [linha.r.usuario_id, senha],
  );
  guardar({ usuario: linha.r.usuario_id });
  avisarMudanca();
}

export async function entrar(celular: string, senha: string) {
  const numeros = celular.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  const [usuario] = await rodar<{ id: string }>(
    "migrador",
    `select u.id from auth.users u where u.phone = $1 and ${sua_senha}`,
    [`55${numeros}`, senha],
  );
  if (!usuario) throw new Recusa("senha_nao_confere");
  guardar({ usuario: usuario.id });
}

/** Botões da demonstração: entram sem senha, com um acesso que só existe neste navegador. */
export async function entrar_na_demonstracao(quem: "dono" | { cupom: string }) {
  const [usuario] = await rodar<{ id: string }>(
    "migrador",
    quem === "dono"
      ? "select usuario_id as id from public.donos limit 1"
      : "select usuario_id as id from public.parceiros where cupom = $1",
    quem === "dono" ? [] : [quem.cupom],
  );
  if (!usuario) throw new Recusa("sem_acesso");
  guardar({ usuario: usuario.id });
}

export const sair = () => guardar({ usuario: null });

export const quem_sou = () =>
  lerMemoria().usuario ? chamar<T.Quem>("quem_sou") : Promise.resolve(null);

// Painel do dono --------------------------------------------------------------------------

export const painel_resumo = (periodo?: T.Periodo) =>
  chamar<T.Resumo>("painel_resumo", periodo?.inicio ?? null, periodo?.fim ?? null);

export const painel_parceiros = (periodo?: T.Periodo) =>
  listar<T.ParceiroDoPainel>("select * from public.painel_parceiros($1, $2)", [
    periodo?.inicio ?? null,
    periodo?.fim ?? null,
  ]);

const DIA = "(criado_em at time zone 'America/Sao_Paulo')::date";

const FILTRO_DE_PEDIDOS = `
  ($1::text is null or situacao = $1)
  and ($2::date is null or ${DIA} >= $2) and ($3::date is null or ${DIA} <= $3)
  and ($4::text is null or plano = $4)
  and ($5::text is null or cupom = $5 or ($5 = 'sem' and cupom is null))
  and ($6::text is null or strpos(numero::text, $6) > 0 or strpos(codigo, upper($6)) > 0
    or strpos(coalesce(cupom, ''), upper($6)) > 0 or strpos(lower(cliente_nome), lower($6)) > 0
    or ($7 <> '' and strpos(cliente_whatsapp, $7) > 0))`;

const valoresDoFiltro = (f: T.FiltroDePedidos) => [
  f.situacao ?? null,
  f.inicio ?? null,
  f.fim ?? null,
  f.plano || null,
  f.cupom || null,
  f.busca?.trim() || null,
  (f.busca ?? "").replace(/\D/g, ""),
];

export const painel_pedidos = (filtro: T.FiltroDePedidos) =>
  listar<T.PedidoDoPainel>(
    `select * from public.painel_pedidos where ${FILTRO_DE_PEDIDOS}
     order by criado_em ${filtro.antigosPrimeiro ? "asc" : "desc"}, numero desc limit $8 offset $9`,
    [...valoresDoFiltro(filtro), filtro.limite ?? 1000, filtro.pular ?? 0],
  );

export async function contar_pedidos(filtro: T.FiltroDePedidos) {
  const [contagem] = await listar<T.ContagemDePedidos & { confirmado_centavos: number }>(
    `select count(*) filter (where situacao = 'confirmado') as confirmado,
       count(*) filter (where situacao = 'cancelado') as cancelado, count(*) as todos,
       coalesce(sum(total_centavos) filter (where situacao = 'confirmado'), 0) as confirmado_centavos
     from public.painel_pedidos where ${FILTRO_DE_PEDIDOS}`,
    valoresDoFiltro({ ...filtro, situacao: undefined }),
  );
  return contagem ?? { confirmado: 0, cancelado: 0, todos: 0, confirmado_centavos: 0 };
}

export const confirmar_pedido = (numero: number) =>
  mudando(chamar<{ ja_estava_confirmado: boolean }>("confirmar_pedido", numero));

export const cancelar_pedido = (numero: number) =>
  mudando(rodar("authenticated", "select public.cancelar_pedido($1)", [numero]));

const FILTRO_DE_APARELHOS = `
  ($1::text is null or plano = $1) and ($2::text is null or cupom = $2 or ($2 = 'sem' and cupom is null))
  and ($3::text is null or strpos(codigo, upper($3)) > 0 or strpos(lower(coalesce(cliente_nome, '')), lower($3)) > 0
    or ($4 <> '' and strpos(coalesce(cliente_whatsapp, ''), $4) > 0))`;

export async function painel_aparelhos(filtro: T.FiltroDeAparelhos) {
  const grupo = filtro.grupo ?? "todos";
  const valores = [
    filtro.plano || null,
    filtro.cupom || null,
    filtro.busca?.trim() || null,
    (filtro.busca ?? "").replace(/\D/g, ""),
  ];
  const [linhas, [contagem]] = await Promise.all([
    listar<T.AparelhoDoPainel>(
      `select * from public.painel_aparelhos where ${FILTRO_DE_APARELHOS}
         and ($5 = 'todos' or situacao = $5 or ($5 = 'vence_em_7_dias' and vence_em_7_dias))
       order by ultimo_acesso desc nulls last, codigo limit $6 offset $7`,
      [...valores, grupo, filtro.limite ?? 1000, filtro.pular ?? 0],
    ),
    listar<Record<Exclude<T.GrupoDeAparelhos, "novo">, number>>(
      `select count(*) as todos, count(*) filter (where situacao = 'ativo') as ativo,
         count(*) filter (where situacao = 'em_teste') as em_teste,
         count(*) filter (where vence_em_7_dias) as vence_em_7_dias,
         count(*) filter (where situacao = 'vencido') as vencido,
         count(*) filter (where situacao = 'teste_encerrado') as teste_encerrado
       from public.painel_aparelhos where ${FILTRO_DE_APARELHOS}`,
      valores,
    ),
  ]);
  return { linhas, contagem };
}

export const liberar_aparelho = (codigo: string, plano: T.Plano) =>
  mudando(chamar<string | null>("liberar_aparelho", codigo, plano));

export const cadastrar_parceiro = (novo: T.NovoParceiro) =>
  mudando(
    chamar<T.ConviteCriado>(
      "cadastrar_parceiro",
      novo.nome,
      novo.whatsapp,
      novo.cupom,
      novo.desconto_pct,
      novo.bonus_pct,
      novo.cupom_ativo,
      novo.interessado ?? null,
    ),
  );

export const criar_convite = (parceiro: string) =>
  mudando(chamar<T.ConviteCriado>("criar_convite", parceiro));

export const mudar_parceiro = (
  id: string,
  {
    desconto_pct,
    bonus_pct,
    cupom_ativo,
  }: Pick<T.Parceiro, "desconto_pct" | "bonus_pct" | "cupom_ativo">,
) =>
  mudando(
    rodar(
      "authenticated",
      "update public.parceiros set desconto_pct = $2, bonus_pct = $3, cupom_ativo = $4 where id = $1",
      [id, desconto_pct, bonus_pct, cupom_ativo],
    ),
  );

/** O dono recebe os de todos; o parceiro, só os dele. Quem decide é a regra de acesso do banco. */
export const saques = () =>
  listar<T.Saque>("select * from public.saques order by coalesce(pago_em, pedido_em) desc");

export const vendas_do_saque = (saque: string) =>
  listar<T.VendaDoSaque>(
    `select d.numero, d.confirmado_em, v.codigo, v.plano_nome, d.total_centavos, d.bonus_centavos
     from public.pedidos d join public.painel_pedidos v on v.numero = d.numero
     where d.saque_id = $1 order by d.confirmado_em desc`,
    [saque],
  );

export const marcar_saque_pago = (saque: string, chaveCopiada: string) =>
  mudando(chamar<{ ja_estava_pago: boolean }>("marcar_saque_pago", saque, chaveCopiada));

export const interessados = () =>
  listar<T.Interessado>("select * from public.interessados order by criado_em desc");

export const mudar_interessado = (id: string, situacao: "novo" | "em_conversa" | "descartado") =>
  mudando(
    rodar("authenticated", "update public.interessados set situacao = $2 where id = $1", [
      id,
      situacao,
    ]),
  );

export const planos = () => listar<T.PlanoDoPainel>("select * from public.planos order by ordem");

export async function ajustes() {
  const [linha] = await listar<T.Ajustes>("select * from public.ajustes");
  if (!linha) throw new Recusa("sem_acesso");
  return linha;
}

/** Preços e ajustes vão juntos: ou muda tudo, ou nada. */
export async function salvar_ajustes(
  novos: T.Ajustes,
  precos: Pick<T.PlanoDoPainel, "codigo" | "preco_centavos" | "a_venda">[],
) {
  const colunas = [
    "plano_destaque",
    "teste_ligado",
    "teste_dias",
    "aviso_dias",
    "desconto_padrao",
    "bonus_padrao",
    "whatsapp_suporte",
    "email_recibos",
    "pagina_assinatura",
    "pix_chave",
    "pix_nome",
    "cancelar_apos_horas",
  ] as const;
  await mudando(
    rodar(
      "authenticated",
      `with precos as (
         update public.planos p set preco_centavos = n.preco_centavos, a_venda = n.a_venda
         from jsonb_to_recordset($1::jsonb) n (codigo text, preco_centavos integer, a_venda boolean)
         where p.codigo = n.codigo returning 1
       )
       update public.ajustes a set (${colunas.join(", ")}) = (
         select ${colunas.map((coluna) => `n.${coluna}`).join(", ")}
         from jsonb_populate_record(null::public.ajustes, $2::jsonb) n
       )`,
      [JSON.stringify(precos), JSON.stringify(novos)],
    ),
  );
  await ofertas();
}

// Painel do parceiro ------------------------------------------------------------------------

export async function meu_parceiro() {
  const [eu] = await listar<T.Parceiro>("select * from public.parceiros");
  if (!eu) throw new Recusa("sem_acesso");
  return eu;
}

export const meu_resumo = () => chamar<T.Numeros>("meu_resumo");

export const minhas_vendas = (limite: number, pular: number) =>
  listar<T.Venda>("select * from public.minhas_vendas($1, $2)", [limite, pular]);

export const salvar_chave_pix = (tipo: T.TipoDePix, chave: string) =>
  mudando(rodar("authenticated", "select public.salvar_chave_pix($1, $2)", [tipo, chave]));

export const pedir_saque = () =>
  mudando(chamar<{ valor_centavos: number; vendas: number }>("pedir_saque"));
