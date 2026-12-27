// Busca no TMDB as capas e cenas dos títulos de design/titulos.json, na hora de gerar as telas.
// A chave só é usada aqui, fora do navegador. O que volta são endereços de imagem, nunca a imagem.

const CAMINHOS = { filme: "movie", serie: "tv" };
// O endereço vem de fora e entra no HTML: só passa nome de arquivo.
const arquivo = (caminho) => (/^\/[\w.-]+$/.test(caminho) ? caminho : null);

async function buscarTitulo(nome, { tipo, ano, id, temporada }, chave) {
  const extra = temporada ? `&append_to_response=season/${temporada}` : "";
  const resposta = await fetch(
    `https://api.themoviedb.org/3/${CAMINHOS[tipo]}/${id}?language=pt-BR${extra}`,
    { headers: { Authorization: `Bearer ${chave}` }, signal: AbortSignal.timeout(10_000) },
  );
  if (!resposta.ok) throw new Error(`o TMDB respondeu ${resposta.status}`);
  const dados = await resposta.json();
  // Ano diferente quer dizer id de outro título com o mesmo nome.
  const estreia = dados.release_date ?? dados.first_air_date ?? "";
  if (!estreia.startsWith(String(ano))) throw new Error("o ano não confere com o do TMDB");

  const episodios = dados[`season/${temporada}`]?.episodes ?? [];
  return [
    [nome, { capa: arquivo(dados.poster_path), cena: arquivo(dados.backdrop_path) }],
    ...episodios.map((ep) => [
      `${nome} T${temporada}:E${ep.episode_number}`,
      { cena: arquivo(ep.still_path) },
    ]),
  ];
}

/** Devolve { "Cidade de Deus": { capa: "/x.jpg", cena: "/y.jpg" } }. O que falhar fica de fora. */
export async function buscarImagens(titulos, chave) {
  if (!chave) return {};
  const nomes = Object.keys(titulos);
  const respostas = await Promise.allSettled(
    nomes.map((nome) => buscarTitulo(nome, titulos[nome], chave)),
  );
  const falhas = nomes.flatMap((nome, i) =>
    respostas[i].status === "rejected" ? [{ nome, motivo: respostas[i].reason.message }] : [],
  );
  for (const [motivo, lista] of Object.entries(Object.groupBy(falhas, (f) => f.motivo))) {
    console.warn(`Capa genérica em ${lista.map((f) => f.nome).join(", ")}: ${motivo}`);
  }
  return Object.fromEntries(respostas.flatMap((r) => r.value ?? []));
}
