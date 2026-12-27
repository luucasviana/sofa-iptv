// Aplica as migrations num Postgres vazio, em memória, e roda os testes de database/.
// Depois põe os dados de exemplo e roda de novo: as regras valem nos dois casos, e o
// exemplo.test.sql confere os números das telas.
//
// Os arquivos de teste são pgTAP comum: também rodam com `supabase test db`.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { pgtap } from "@electric-sql/pglite-pgtap";

const RAIZ = join(import.meta.dirname, "..");
const ler = (...partes) => readFileSync(join(RAIZ, ...partes), "utf8");

async function executar(db, nome, sql) {
  try {
    return await db.exec(sql);
  } catch (erro) {
    const linha = erro.position ? sql.slice(0, Number(erro.position)).split("\n").length : "?";
    const detalhe = [erro.message, erro.detail, erro.where].filter(Boolean).join("\n  ");
    throw new Error(`${nome}, linha ${linha}: ${detalhe}`);
  }
}

async function testar(db, arquivos) {
  let certos = 0;
  const falhas = [];
  for (const arquivo of arquivos) {
    let linhas = [];
    try {
      const respostas = await executar(db, arquivo, ler("tests", "database", arquivo));
      linhas = respostas
        .flatMap((r) => r.rows.flatMap((linha) => Object.values(linha)))
        .filter((valor) => typeof valor === "string")
        .flatMap((valor) => valor.split("\n"));
    } catch (erro) {
      falhas.push(erro.message);
      await db.exec("rollback");
    }
    const previstos = Number(linhas.find((l) => /^1\.\.\d+$/.test(l))?.slice(3) ?? 0);
    const feitos = linhas.filter((l) => /^ok /.test(l)).length;
    const erros = linhas.flatMap((l, i) => {
      if (!/^not ok /.test(l)) return [];
      const fim = linhas.findIndex((m, j) => j > i && !m.startsWith("#"));
      return [`${arquivo}: ${linhas.slice(i, fim < 0 ? undefined : fim).join("\n  ")}`];
    });
    if (linhas.length > 0 && (previstos === 0 || feitos + erros.length !== previstos)) {
      erros.push(`${arquivo}: previa ${previstos} testes e rodou ${feitos + erros.length}`);
    }
    certos += feitos;
    falhas.push(...erros);
    console.log(`  ${erros.length || !linhas.length ? "FALHOU" : "ok"}  ${arquivo} (${feitos})`);
  }
  return { certos, falhas };
}

const db = await PGlite.create({ extensions: { pgcrypto, pgtap } });
await db.exec("create schema extensions; create extension pgtap with schema extensions;");
await executar(db, "simulado.sql", ler("demonstracao", "simulado.sql"));

for (const arquivo of readdirSync(join(RAIZ, "migrations")).sort()) {
  await executar(db, arquivo, `begin;\n${ler("migrations", arquivo)}\ncommit;`);
}
console.log("Migrations aplicadas num banco vazio.");

const testes = readdirSync(join(RAIZ, "tests", "database")).sort();
const vazio = await testar(
  db,
  testes.filter((t) => t !== "exemplo.test.sql"),
);

await executar(db, "seed.sql", ler("seed.sql"));
console.log("Dados de exemplo aplicados.");
const cheio = await testar(db, testes);
await db.close();

const falhas = [...vazio.falhas, ...cheio.falhas];
for (const falha of falhas) console.error(`\n${falha}`);
console.log(`\n${vazio.certos + cheio.certos} conferências certas, ${falhas.length} falhas.`);
process.exitCode = falhas.length > 0 ? 1 : 0;
