# SofáIPTV

Player de IPTV para Roku, Android TV, Google TV e TV Box. A pessoa cadastra a própria lista pelo celular e assiste na TV.

Este repositório tem o design completo do produto e uma vitrine para navegar por ele.

![Tela de início do SofáIPTV](public/miniaturas/capa.webp)

## Em que pé está

| Parte                                                                                   | Situação                       |
| --------------------------------------------------------------------------------------- | ------------------------------ |
| Design: 84 telas (app de TV, site, painel do dono, painel do parceiro e guia de design) | Pronto                         |
| Vitrine das telas (este site)                                                           | Funcionando                    |
| Parte web: site, assinatura por Pix, painel do dono e painel do parceiro                | Em construção                  |
| App de TV                                                                               | Só o desenho, sem código ainda |

As telas da vitrine são protótipos: os links entre elas funcionam e algumas respondem ao clique, mas nada é salvo nem cobrado.

**Dados de demonstração:** os filmes e as séries são reais. Canais, clientes, números, telefones, e-mails e códigos de TV são inventados.

## Como rodar

Precisa do Node 24. Não usa banco de dados, e a única variável de ambiente é opcional.

```bash
git clone https://github.com/luucasviana/sofa-iptv.git
cd sofa-iptv
npm install
npm run dev
```

Abra http://localhost:3210.

| Comando                              | O que faz                                                 |
| ------------------------------------ | --------------------------------------------------------- |
| `npm run dev`                        | Gera as telas e abre a vitrine em modo de desenvolvimento |
| `npm run build` e `npm run start`    | Versão de produção, na mesma porta                        |
| `npm run telas`                      | Gera as páginas das telas a partir de `design/`           |
| `npm run miniaturas`                 | Refaz as miniaturas. Rode depois de mudar uma tela        |
| `npm run ds`                         | Confere se a interface só usa o design system             |
| `npm run lint` e `npm run typecheck` | Estilo do código e tipos                                  |
| `npm test`                           | Testes do motor das telas                                 |
| `npm run test:e2e`                   | Testes no navegador. Pede `npm run build` antes           |

Os testes no navegador e as miniaturas usam o Edge já instalado. Para usar o Chrome, defina `CANAL=chrome`.

### Capas de filmes e séries

Sem configurar nada, as telas mostram uma capa genérica. As capas de verdade vêm do [TMDB](https://www.themoviedb.org), com a sua própria chave, gratuita para uso sem fim comercial:

1. Crie uma conta no TMDB e abra a página [API](https://www.themoviedb.org/settings/api) nas configurações da conta.
2. Peça uma chave de desenvolvedor e copie o **API Read Access Token**, o código mais longo da página.
3. Copie `.env.example` para `.env.local` e cole o código em `API_LEITURA_TMDB`.
4. Rode `npm run dev` de novo. Na Vercel, cadastre a mesma variável no projeto.

O código só é lido na hora de gerar as telas e nunca vai para o navegador. As imagens são carregadas direto do TMDB, e nenhuma fica neste repositório.

Quem publicar o site precisa seguir os [termos do TMDB](https://www.themoviedb.org/api-terms-of-use):

- manter o crédito no rodapé;
- publicar de novo pelo menos a cada 6 meses, o prazo máximo para guardar os dados;
- ter um contrato com o TMDB se o uso for comercial.

## Estrutura

```
design/                  as 84 telas (.dc.html) e o canvas.json, com título, tamanho e seção de cada uma
design/titulos.json      filmes e séries das telas, com tipo, ano e id no TMDB
scripts/gerar-telas.mjs  transforma design/ em páginas estáticas
scripts/telas/           motor das telas, usado no gerador e no navegador
src/app/                 páginas da vitrine
src/components/ui/       design system: componentes e catálogo
src/components/vitrine/  peças da vitrine, montadas com ui/
public/miniaturas/       imagens leves das telas
tests/                   testes no navegador
```

`public/quadros/` e `src/gerado/` são gerados e ficam fora do Git.

### Como uma tela vira página

Cada arquivo de `design/` tem HTML com lacunas (`{{valor}}`), repetições (`<sc-for>`), condições (`<sc-if>`) e uma classe que calcula os valores. O gerador monta o HTML pronto. As telas com estado levam junto um motor pequeno em JavaScript puro, que redesenha só o que mudou a cada clique.

Onde entra uma capa, a tela tem `data-capa` (em pé), `data-cena` (deitada) ou `data-fundo` com o nome do título. Título novo precisa entrar em `design/titulos.json`.

Para mudar uma tela, edite o arquivo em `design/` e rode `npm run telas`. Com o `npm run dev` aberto, atualize a página.

## Ferramentas

Next.js, React, TypeScript e Tailwind CSS. O Biome cuida do estilo do código e o Playwright dos testes.

## Créditos

As capas e as informações de filmes e séries vêm do TMDB. This product uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.

## Licença

[MIT](LICENSE)
