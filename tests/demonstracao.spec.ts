import { expect, type Locator, type Page, test } from "@playwright/test";

// Cada teste tem um navegador limpo, então monta o próprio banco: a primeira página demora.
test.describe.configure({ timeout: 120_000 });
const NA_ESPERA = { timeout: 60_000 };

const titulo = (page: Page, nome: string | RegExp) =>
  page.getByRole("heading", { level: 1, name: nome });

async function semRolagemLateral(page: Page) {
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBeLessThanOrEqual(0);
}

async function entrarComo(page: Page, quem: "dono" | "parceiro" | "Bruna") {
  await page.goto("/entrar");
  await page.getByRole("button", { name: `Entrar como ${quem}`, exact: true }).click();
  const chegou = { dono: "Visão geral", parceiro: "Olá, Carlos", Bruna: "Olá, Bruna" }[quem];
  await expect(titulo(page, chegou)).toBeVisible(NA_ESPERA);
}

/** Endereços pedidos fora do próprio site: a demonstração não manda nada para ninguém. */
function pedidosParaFora(page: Page) {
  const fora: string[] = [];
  page.on("request", (pedido) => {
    const { protocol, hostname } = new URL(pedido.url());
    if (protocol.startsWith("http") && hostname !== "localhost") fora.push(pedido.url());
  });
  return fora;
}

/** Os arquivos do banco saem da build comprimidos, com o nome terminado em .gz. */
function arquivosDoBanco(page: Page) {
  const baixados: string[] = [];
  page.context().on("request", (pedido) => {
    if (/pglite|initdb|\.gz(\?|$)/.test(pedido.url())) baixados.push(pedido.url());
  });
  return baixados;
}

const cartao = (page: Page, nome: string) => page.getByRole("region", { name: nome, exact: true });

/** O mesmo dado aparece em tabela no computador e em cartão no celular: vale o que está visível. */
const linhaVisivel = (page: Page, texto: string | RegExp): Locator =>
  page.locator("tr:visible, li:visible").filter({ hasText: texto }).first();

test("da indicação ao bônus: cliente assina, dono confirma, parceiro vê a venda", async ({
  page,
}) => {
  const fora = pedidosParaFora(page);

  // O link do parceiro guarda o cupom.
  await page.goto("/c/ABC123");
  await expect(page.getByText("Você veio pela indicação de Carlos M.")).toBeVisible(NA_ESPERA);
  await semRolagemLateral(page);

  // A TV do cliente nasce aqui, e o celular já sabe qual é.
  await page.goto("/tv");
  await expect(titulo(page, "Cadastre a sua lista pelo celular")).toBeVisible(NA_ESPERA);
  await page.getByRole("link", { name: "Assinar pelo celular" }).click();
  await expect(page.getByText("Cupom da indicação de Carlos M.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Anual/ })).toBeChecked();
  await page.getByRole("button", { name: "Preencher com um exemplo" }).click();
  await semRolagemLateral(page);
  // Dois toques seguidos fazem um pedido só.
  await page.getByRole("button", { name: "Pagar R$ 62,91 com Pix" }).dblclick();

  await expect(page.getByText("Este Pix é de mentira.")).toBeVisible();
  await expect(page.getByText("Pedido nº 1048")).toBeVisible();
  await semRolagemLateral(page);
  await page.getByRole("button", { name: "Já fiz o Pix" }).click();
  await expect(titulo(page, "Recebemos o seu aviso")).toBeVisible();

  // O dono confere e confirma.
  await page.getByRole("button", { name: "Entrar como dono e confirmar" }).click();
  const janela = page.getByRole("dialog", { name: "Confirmar este pagamento?" });
  await expect(janela).toContainText("Pedido nº 1048");
  await expect(janela).toContainText("Carlos M. ganha R$ 12,58 de bônus");
  await janela.getByRole("button", { name: "Sim, o Pix caiu. Confirmar" }).dblclick();
  await expect(page.getByText("Pagamento do pedido nº 1048 confirmado")).toBeVisible();
  await expect(page.getByText("Mostrando 8 de 59 pedidos confirmados")).toBeVisible();
  await semRolagemLateral(page);

  // A página do cliente e a TV mudam sozinhas.
  await page.goto("/assinar/pix");
  await expect(titulo(page, "Pagamento confirmado!")).toBeVisible(NA_ESPERA);
  await expect(page.getByText("03/12/2027")).toBeVisible();
  await semRolagemLateral(page);
  await page.getByRole("link", { name: "Voltar para a TV" }).click();
  await expect(titulo(page, "Assinatura ativa!")).toBeVisible();

  // O parceiro vê a venda e o bônus.
  await page.goto("/assinar/pix");
  await page.getByRole("button", { name: "Entrar como parceiro e ver o bônus" }).click(NA_ESPERA);
  await expect(titulo(page, "Olá, Carlos")).toBeVisible();
  await expect(cartao(page, "Usaram seu cupom")).toContainText("26");
  await expect(cartao(page, "Seu bônus")).toContainText("R$ 88,06");
  await expect(page.getByText("Mostrando 9 de 26 pedidos")).toBeVisible();
  await expect(linhaVisivel(page, "Libera em 12/12")).toContainText("R$ 12,58");
  await semRolagemLateral(page);

  expect(fora).toEqual([]);
});

test("do pedido de saque ao Recebido: parceiro pede, dono paga, parceiro confere", async ({
  page,
}) => {
  await entrarComo(page, "Bruna");
  const bonus = cartao(page, "Seu bônus");
  await expect(bonus).toContainText("R$ 6,29");
  await page.getByRole("button", { name: "Solicitar saque" }).dblclick();
  await expect(page.getByText("Saque de R$ 6,29 pedido")).toBeVisible();
  await expect(linhaVisivel(page, "Saque pedido")).toContainText("R$ 6,29");

  await page.getByRole("button", { name: "Ver o painel do dono" }).click();
  await expect(page.getByRole("link", { name: /^2 saques para pagar/ })).toBeVisible();
  await page.goto("/painel/parceiros?parceiro=BRUNA10");
  const revisao = cartao(page, "Parceiro Bruna S.");
  await expect(revisao).toContainText("bruna@example.com", NA_ESPERA);
  await expect(revisao).toContainText("1 venda liberada");
  await revisao.getByRole("button", { name: "Pagamento efetuado" }).click();
  await expect(revisao).toContainText("Saque de R$ 6,29 marcado como pago");
  await expect(cartao(page, "Últimos repasses")).toContainText("R$ 6,29");
  await semRolagemLateral(page);

  await entrarComo(page, "Bruna");
  await expect(linhaVisivel(page, /23\/11.*Recebido|Recebido.*23\/11/s)).toBeVisible();
  await expect(cartao(page, "Seus repasses")).toContainText("Pago por Pix");
  await expect(cartao(page, "Recebido em 30 dias")).toContainText("R$ 41,33");

  // Sem valor disponível não há o que sacar, e a página diz por quê.
  await expect(page.getByRole("button", { name: "Solicitar saque" })).toBeDisabled();
  await expect(page.getByText("Ainda não há bônus liberado para sacar.")).toBeVisible();
});

test("o pagamento confirmado fica, mesmo recarregando na mesma hora", async ({ page }) => {
  await entrarComo(page, "dono");
  // Um pedido por volta: são os três que os dados de exemplo deixam para confirmar.
  for (const [volta, pedido] of [1047, 1045, 1044].entries()) {
    await page.goto(`/painel/pedidos?pedido=${pedido}`);
    const janela = page.getByRole("dialog", { name: "Confirmar este pagamento?" });
    await expect(janela).toContainText(`Pedido nº ${pedido}`, NA_ESPERA);
    // Recarrega de dentro da página, no instante em que a mensagem aparece.
    const recarregou = page.waitForEvent("load");
    await page.evaluate((mensagem) => {
      new MutationObserver((_, observador) => {
        if (!document.body.textContent?.includes(mensagem)) return;
        observador.disconnect();
        location.reload();
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }, `Pagamento do pedido nº ${pedido} confirmado`);
    await janela.getByRole("button", { name: "Sim, o Pix caiu. Confirmar" }).click();
    await recarregou;
    const contagem = page.getByText(/^Mostrando 8 de \d+ pedidos confirmados$/);
    await expect(contagem).toBeVisible(NA_ESPERA);
    await expect(contagem).toHaveText(`Mostrando 8 de ${59 + volta} pedidos confirmados`);
  }
});

test("recusa cupom que não existe e cupom na segunda compra", async ({ page }) => {
  const campo = page.getByLabel("Cupom de desconto (opcional)");
  const aplicar = page.getByRole("button", { name: "Aplicar" });
  await page.goto("/c/NAOEXISTE");
  await expect(page.getByText("Este cupom não existe ou está pausado.")).toBeVisible(NA_ESPERA);

  await page.goto("/tv");
  await page.getByRole("link", { name: "Assinar pelo celular" }).click(NA_ESPERA);
  await expect(page.getByRole("button", { name: "Pagar R$ 69,90 com Pix" })).toBeEnabled();
  await campo.fill("NAOEXISTE");
  await aplicar.click();
  await expect(page.getByText("Este cupom não existe ou está pausado.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pagar/ })).toBeDisabled();

  // Esta TV dos dados de exemplo já comprou com cupom.
  await page.goto("/lista");
  await page.getByLabel("Código da TV").fill("0E1020 30405D");
  await expect(page.getByLabel("Código da TV")).toHaveValue("0E:10:20:30:40:5D");
  await page.getByLabel("Chave").fill("402816");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(titulo(page, "Cadastrar lista")).toBeVisible(NA_ESPERA);
  await page.goto("/assinar");
  await expect(page.getByText("Plano Anual (renovação)")).toBeVisible(NA_ESPERA);
  await campo.fill("ABC123");
  await aplicar.click();
  await expect(page.getByText("O cupom vale só na primeira compra de cada TV")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pagar/ })).toBeDisabled();

  await page.getByRole("button", { name: "Remover" }).click();
  await expect(page.getByRole("button", { name: "Pagar R$ 69,90 com Pix" })).toBeEnabled();
});

test("recusa código e chave que não conferem e aceita a lista de exemplo", async ({ page }) => {
  await page.goto("/lista");
  await page.getByLabel("Código da TV").fill("0E:10:20:30:40:5D");
  await page.getByLabel("Chave").fill("000000");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("O código ou a chave não conferem.")).toBeVisible(NA_ESPERA);
  await expect(page).toHaveURL("/lista");

  await page.goto("/tv");
  await page.getByRole("link", { name: "Cadastrar a lista" }).click(NA_ESPERA);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Não digite uma lista de verdade.")).toBeVisible();
  await semRolagemLateral(page);
  await page.getByRole("button", { name: "Enviar para a TV" }).click();
  await expect(titulo(page, "Lista enviada para a TV")).toBeVisible();
  await page.getByRole("link", { name: "Olhar para a TV" }).click();
  await expect(titulo(page, "Faltam 7 dias do seu teste")).toBeVisible();
});

test("os números do dono batem com o desenho", async ({ page }) => {
  await entrarComo(page, "dono");
  await expect(page.getByText("Quinta-feira, 03/12/2026.")).toBeVisible();
  await expect(page.getByText("R$ 82,71 esperando você conferir no banco")).toBeVisible();
  await expect(page.getByText("Carlos M. pediu R$ 32,34 hoje às 11:32")).toBeVisible();
  await expect(page.getByText("17 assinaturas: lembre no WhatsApp")).toBeVisible();
  const visao: [string, string[]][] = [
    ["Faturamento", ["R$ 3.298,56", "19% acima do mês anterior", "58 pagamentos confirmados"]],
    ["Depois dos bônus", ["R$ 2.904,57", "R$ 393,99 de bônus"]],
    ["Assinantes ativos", ["412", "51 novos · 7 renovaram"]],
    ["Em teste grátis", ["38", "27% dos testes viram assinatura"]],
    ["Vendas por dia", ["O melhor dia foi 16/11, com 4."]],
    ["Vendas por plano", ["R$ 2.145,93", "R$ 1.018,98", "R$ 133,65"]],
  ];
  for (const [nome, textos] of visao) {
    for (const texto of textos) await expect(cartao(page, nome)).toContainText(texto);
  }
  await expect(linhaVisivel(page, "Carlos M.")).toContainText("R$ 258,78");
  await semRolagemLateral(page);

  const menu = page.getByRole("navigation", { name: "Painel" }).filter({ visible: true });
  await menu.getByRole("link", { name: /Pedidos/ }).click();
  await expect(page.getByText("Mostrando 8 de 58 pedidos confirmados")).toBeVisible();
  await expect(page.getByRole("button", { name: /Cancelados 9/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Todos 70/ })).toBeVisible();
  await expect(page.getByText("Confirmado no período: R$ 3.298,56")).toBeVisible();
  await semRolagemLateral(page);

  await menu.getByRole("link", { name: /Aparelhos/ }).click();
  for (const grupo of [
    "Todos 648",
    "Ativos 412",
    "Em teste 38",
    "Vencem em 7 dias 17",
    "Vencidos 63",
    "Teste encerrado 135",
  ]) {
    await expect(page.getByRole("button", { name: grupo })).toBeVisible();
  }
  await semRolagemLateral(page);

  await menu.getByRole("link", { name: /Parceiros/ }).click();
  await expect(cartao(page, "Bônus ainda não pago")).toContainText("R$ 102,93");
  await expect(cartao(page, "Pago nos últimos 30 dias")).toContainText("R$ 291,06");
  await expect(cartao(page, "Vendas com cupom")).toContainText("40 de 58");
  await semRolagemLateral(page);

  await page.getByRole("link", { name: /Interessados/ }).click();
  await expect(page.getByText("Mostrando 5 de 5 para chamar")).toBeVisible();
  await expect(cartao(page, "Viraram parceiros")).toContainText("4");
  await semRolagemLateral(page);

  await menu.getByRole("link", { name: /Ajustes/ }).click();
  await expect(page.getByLabel("Preço do plano Anual")).toHaveValue("69,90");
  await semRolagemLateral(page);
});

test("os números do parceiro batem com o desenho", async ({ page }) => {
  await entrarComo(page, "parceiro");
  await expect(cartao(page, "Seu bônus")).toContainText("R$ 75,48");
  await expect(cartao(page, "Seu bônus")).toContainText("R$ 43,14 ainda no prazo de 10 dias");
  await expect(cartao(page, "Recebido em 30 dias")).toContainText("R$ 183,30");
  await expect(cartao(page, "Usaram seu cupom")).toContainText("25");
  await expect(cartao(page, "Pagaram e estão ativos")).toContainText("21");
  await expect(cartao(page, "Seus repasses")).toContainText("R$ 32,34");
  // O saque de exemplo já está pedido: não dá para pedir outro.
  await expect(page.getByRole("button", { name: "Solicitar saque" })).toBeDisabled();
  await expect(page.getByText("Você já tem um saque esperando pagamento.")).toBeVisible();
  await semRolagemLateral(page);
});

test("o parceiro não abre o painel do dono", async ({ page }) => {
  await page.goto("/painel/pedidos");
  await expect(page.getByText("Entre para ver o painel")).toBeVisible(NA_ESPERA);
  await entrarComo(page, "parceiro");
  for (const rota of ["/painel", "/painel/pedidos", "/painel/ajustes"]) {
    await page.goto(rota);
    await expect(page.getByText("Esta parte é só do dono do app")).toBeVisible(NA_ESPERA);
    await expect(page.getByText("R$")).toHaveCount(0);
  }
});

test("o convite cria a senha do parceiro e só funciona uma vez", async ({ page }) => {
  const senha = `teste-${Date.now()}`;
  await entrarComo(page, "dono");
  await page.goto("/painel/parceiros/novo");
  await page.getByRole("button", { name: "Preencher com um exemplo" }).click(NA_ESPERA);
  await page.getByLabel("Código do cupom").fill("ABC123");
  await page.getByRole("button", { name: "Cadastrar parceiro" }).click();
  await expect(page.getByText("Já existe um parceiro com este cupom.")).toBeVisible();
  await page.getByLabel("Código do cupom").fill("FER10");
  await page.getByRole("button", { name: "Cadastrar parceiro" }).click();
  await expect(page.getByRole("heading", { name: "Parceiro cadastrado" })).toBeVisible();
  await semRolagemLateral(page);

  await page.getByRole("link", { name: "Abrir como o parceiro" }).click();
  await expect(titulo(page, "Olá, Fernanda!")).toBeVisible();
  const convite = page.url();
  await page.getByLabel("Crie uma senha").fill("curta");
  await page.getByRole("button", { name: "Criar senha e entrar" }).click();
  await expect(page.getByText("A senha precisa ter pelo menos 8 caracteres.")).toBeVisible();
  await page.getByLabel("Crie uma senha").fill(senha);
  await page.getByLabel("Repita a senha").fill(senha);
  await page.getByRole("button", { name: "Criar senha e entrar" }).click();
  await expect(titulo(page, "Olá, Fernanda")).toBeVisible();
  await expect(page.getByText("Ninguém usou o seu cupom ainda")).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(titulo(page, "Entrar no painel")).toBeVisible();
  await page.getByLabel("Celular (WhatsApp)").fill("00900000202");
  await page.getByLabel("Senha", { exact: true }).fill("outra-senha");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("Celular ou senha não conferem.")).toBeVisible();
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(titulo(page, "Olá, Fernanda")).toBeVisible();

  await page.goto(convite);
  await expect(page.getByText("Este convite já foi usado.")).toBeVisible(NA_ESPERA);
});

test("preço novo aparece no site, e recomeçar volta aos dados de exemplo", async ({ page }) => {
  await entrarComo(page, "dono");
  await page.goto("/painel/ajustes");
  const preco = page.getByLabel("Preço do plano Anual");
  await expect(preco).toHaveValue("69,90", NA_ESPERA);
  const salvar = page.getByRole("button", { name: "Salvar alterações" }).filter({ visible: true });
  await preco.fill("0,50");
  await salvar.click();
  await expect(page.getByText("O preço vai de R$ 1,00 a R$ 10.000,00.")).toBeVisible();
  await preco.fill("79,90");
  await salvar.click();
  await expect(page.getByText("Ajustes salvos")).toBeVisible();

  await page.goto("/site");
  await expect(page.getByText("R$ 79,90")).toBeVisible();

  await page.getByRole("button", { name: "Recomeçar a demonstração" }).click();
  await page.getByRole("button", { name: "Apagar e recomeçar" }).click();
  await expect(page).toHaveURL("/#demonstracao");
  await page.goto("/site");
  await expect(page.getByText("R$ 69,90")).toBeVisible();
});

test("a página inicial e o site não baixam o banco", async ({ page }) => {
  const baixados = arquivosDoBanco(page);
  for (const rota of ["/", "/site"]) {
    await page.goto(rota);
    // Passa pela página inteira: link que aparece na tela pode puxar arquivo antes do clique.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise((pronto) => setTimeout(pronto, 50));
      }
    });
    await page.waitForLoadState("networkidle");
    expect(baixados).toEqual([]);
    await semRolagemLateral(page);
  }

  // Prova de que a conferência enxerga o banco quando ele é mesmo baixado.
  await page.goto("/tv");
  await expect(titulo(page, "Cadastre a sua lista pelo celular")).toBeVisible(NA_ESPERA);
  expect(baixados.length).toBeGreaterThan(0);
});

test("a página inicial leva aos três caminhos", async ({ page }) => {
  await page.goto("/");
  const secao = page.getByRole("region", { name: "Teste a demonstração" });
  for (const [nome, rota] of [
    ["Começar como cliente", "/c/ABC123"],
    ["Abrir o painel do dono", "/painel"],
    ["Abrir o painel do parceiro", "/parceiro"],
  ] as const) {
    await expect(secao.getByRole("link", { name: nome })).toHaveAttribute("href", rota);
  }
  await secao.getByRole("link", { name: "Abrir o painel do dono" }).click();
  await page.getByRole("button", { name: "Entrar como dono" }).click(NA_ESPERA);
  await expect(titulo(page, "Visão geral")).toBeVisible(NA_ESPERA);
});
