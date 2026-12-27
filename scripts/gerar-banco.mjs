// Prepara o banco da demonstração, que roda no navegador de quem visita:
//   supabase/ + PGlite  ->  src/gerado/banco/  (o SQL num arquivo só e os binários comprimidos)
//   ofertas()           ->  src/gerado/ofertas.json, para a página do site mostrar os preços sem banco
// uso: npm run banco   (roda sozinho antes do dev e do build)

import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const RAIZ = join(import.meta.dirname, "..");
const SUPABASE = join(RAIZ, "supabase");
const PGLITE = join(RAIZ, "node_modules", "@electric-sql", "pglite", "dist");
const GERADO = join(RAIZ, "src", "gerado");
const SAIDA = join(GERADO, "banco");

const ler = async (...partes) =>
  (await readFile(join(SUPABASE, ...partes), "utf8")).replaceAll("\r\n", "\n");

const migrations = (await readdir(join(SUPABASE, "migrations"))).sort();
const passos = [
  await ler("demonstracao", "simulado.sql"),
  ...(await Promise.all(migrations.map((arquivo) => ler("migrations", arquivo)))),
  await ler("seed.sql"),
  await ler("demonstracao", "acessos.sql"),
];

// Mudou o SQL ou o PGlite, muda a versão: quem já visitou começa um banco novo.
const pacote = await readFile(join(PGLITE, "..", "package.json"), "utf8");
const versao = createHash("sha256")
  .update(JSON.stringify(passos))
  .update(pacote)
  .digest("hex")
  .slice(0, 10);
const anterior = await readFile(join(SAIDA, "tamanho.json"), "utf8").catch(() => "{}");
if (JSON.parse(anterior).versao === versao) {
  console.log("Banco da demonstração já estava pronto.");
  process.exit(0);
}

const db = await PGlite.create({ extensions: { pgcrypto } });
for (const passo of passos) await db.exec(passo);
const { rows } = await db.query("select public.ofertas() as ofertas");
await db.close();

await mkdir(SAIDA, { recursive: true });
await writeFile(join(SAIDA, "banco.json"), `${JSON.stringify({ versao, passos })}\n`);
await writeFile(join(GERADO, "ofertas.json"), `${JSON.stringify(rows[0].ofertas, null, 2)}\n`);

// Comprimidos aqui porque nem todo servidor comprime estes tipos de arquivo.
const comprimidos = await Promise.all(
  ["pglite.wasm", "initdb.wasm", "pglite.data"].map(async (arquivo) => {
    const comprimido = await promisify(gzip)(await readFile(join(PGLITE, arquivo)), { level: 9 });
    await writeFile(join(SAIDA, `${arquivo}.gz`), comprimido);
    return comprimido.length;
  }),
);
const extensao = await readFile(join(PGLITE, "pgcrypto.tar.gz"));
await writeFile(join(SAIDA, "pgcrypto.tar.gz"), extensao);
const bytes = comprimidos.reduce((soma, tamanho) => soma + tamanho, extensao.length);
// Por último: é este arquivo que diz que a preparação terminou.
await writeFile(join(SAIDA, "tamanho.json"), `${JSON.stringify({ versao, bytes })}\n`);
console.log(`Banco da demonstração pronto em src/gerado/banco, ${(bytes / 1e6).toFixed(1)} MB.`);
