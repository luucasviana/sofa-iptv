// O Postgres da demonstração, fora da tela principal. Cada aba tem o seu trabalhador, mas só um deles
// abre o banco: os outros ficam na fila da trava. Se a aba que estava com ele fechar, o próximo assume.
import { IdbFs, PGlite } from "@electric-sql/pglite";
import type { Andamento, Comando, ErroDoBanco, Recado } from "@/lib/demonstracao/mensagens";

const contar = (andamento: Andamento) => postMessage(andamento);

const ARQUIVOS = {
  wasm: new URL("../../gerado/banco/pglite.wasm.gz", import.meta.url),
  dados: new URL("../../gerado/banco/pglite.data.gz", import.meta.url),
  initdb: new URL("../../gerado/banco/initdb.wasm.gz", import.meta.url),
  pgcrypto: new URL("../../gerado/banco/pgcrypto.tar.gz", import.meta.url),
};

let baixados = 0;

/** Baixa contando os bytes, para a tela mostrar o andamento. */
async function baixar(endereco: URL) {
  const resposta = await fetch(endereco);
  if (!resposta.ok || !resposta.body) throw new Error("Não foi possível baixar o banco.");
  return resposta.body.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(pedaco, saida) {
        baixados += pedaco.length;
        contar({ fase: "baixando", bytes: baixados });
        saida.enqueue(pedaco);
      },
    }),
  );
}

const abrirGzip = async (endereco: URL, tipo: string) =>
  new Response((await baixar(endereco)).pipeThrough(new DecompressionStream("gzip")), {
    headers: { "content-type": tipo },
  });

const compilar = async (endereco: URL) =>
  WebAssembly.compileStreaming(await abrirGzip(endereco, "application/wasm"));

/**
 * Grava no navegador o que já está no banco. O PGlite não faz isto no COMMIT de `transaction()`: deixa
 * para o começo da operação seguinte. Roda sem outra consulta no meio, para a cópia sair inteira.
 */
const salvar = (db: PGlite) => db.runExclusive(() => db.syncToFs());

async function abrir(nome: string) {
  const [pgliteWasmModule, initdbWasmModule, fsBundle, pgcrypto, { passos }] = await Promise.all([
    compilar(ARQUIVOS.wasm),
    compilar(ARQUIVOS.initdb),
    abrirGzip(ARQUIVOS.dados, "application/octet-stream").then((r) => r.blob()),
    baixar(ARQUIVOS.pgcrypto).then((corpo) => new Response(corpo).blob()),
    import("@/gerado/banco/banco.json"),
  ]);
  contar({ fase: "preparando" });
  const bundlePath = new URL(URL.createObjectURL(pgcrypto));
  const db = await PGlite.create({
    fs: new IdbFs(nome),
    pgliteWasmModule,
    initdbWasmModule,
    fsBundle,
    extensions: { pgcrypto: { name: "pgcrypto", setup: async () => ({ bundlePath }) } },
  });

  // Uma transação só: se a aba fechar no meio, o próximo a abrir começa de novo.
  const { rows } = await db.query("select 1 from pg_roles where rolname = 'migrador'");
  if (rows.length === 0) {
    await db.transaction(async (tx) => {
      for (const passo of passos) await tx.exec(passo);
      await tx.exec("set session authorization default");
    });
    await salvar(db);
  }
  return db;
}

/**
 * Roda um comando com o papel e o usuário de quem pediu: as regras de acesso valem de verdade.
 * Se ele mudou algum dado, só responde depois de salvar: a tela pode recarregar logo em seguida.
 */
async function executar(db: PGlite, { papel, usuario, sql, valores }: Comando) {
  const { rows, mudou } = await db.transaction(async (tx) => {
    await tx.query(
      "select set_config('role', $1, true), set_config('request.jwt.claims', $2, true)",
      [papel, usuario ? JSON.stringify({ sub: usuario, role: papel }) : ""],
    );
    const { rows } = await tx.query(sql, valores);
    // O Postgres só dá número à transação que grava.
    const { rows: numero } = await tx.query<{ mudou: boolean }>(
      "select pg_current_xact_id_if_assigned() is not null as mudou",
    );
    return { rows, mudou: numero[0]?.mudou };
  });
  if (mudou) await salvar(db);
  return rows;
}

function lerErro(erro: unknown): ErroDoBanco {
  const { code, message, constraint } = erro as {
    code?: string;
    message: string;
    constraint?: string;
  };
  return { codigo: code ?? "", mensagem: message, regra: constraint };
}

const nome = self.name;

navigator.locks.request(`banco:${nome}`, async () => {
  const canal = new BroadcastChannel(`banco:${nome}`);
  const enviar = (recado: Recado) => canal.postMessage(recado);
  try {
    const db = await abrir(nome);
    canal.onmessage = async ({ data }: MessageEvent<Recado>) => {
      if (data.tipo === "alguem") enviar({ tipo: "pronto" });
      if (data.tipo !== "pedido") return;
      try {
        enviar({ tipo: "resposta", id: data.id, linhas: await executar(db, data.comando) });
      } catch (erro) {
        enviar({ tipo: "erro", id: data.id, erro: lerErro(erro) });
      }
    };
    enviar({ tipo: "pronto" });
  } catch (erro) {
    contar({ fase: "falhou", mensagem: lerErro(erro).mensagem });
    return;
  }
  // Segura a trava até a aba fechar.
  await new Promise(() => {});
});
