# SofáIPTV

Comandos, estrutura e chave do TMDB estão no [README](README.md). Textos, nomes no código e mensagens são em português do Brasil, com acentos nos textos.

## Antes de encerrar uma mudança

Rode os passos do CI que a mudança alcança ([ci.yml](.github/workflows/ci.yml)). Mudança de interface pede também abrir a página em `npm run dev`, no computador e no celular: o Next acusa ali erros que o build esconde.

## Design system

- A interface sai de `src/components/ui/` e dos tokens do `@theme` em `src/app/globals.css`. Antes de escrever tela ou componente, leia `src/components/ui/README.md` (regras e catálogo).
- Proibido fora de `ui/`: `<button>`, `<input>`, `<select>` e `<textarea>` nativos. Proibido em qualquer lugar: `text-[Npx]`, cor de paleta crua (`bg-red-500`, `text-[#fff]`) e `z-N` em elemento `fixed`.
- Faltou componente ou variante: crie ou estenda em `ui/` no mesmo commit e rode `npm run ds -- --catalog`. Segunda repetição do mesmo padrão vira componente.
- Cor, fonte, tamanho de texto, sombra e raio padrão do Tailwind estão desligados. Classe fora do `@theme` não gera CSS e não avisa.
- Teste confere papel, nome acessível, texto e `data-*` de estado, em vez de classe CSS.
- `npm run ds` fecha com limite zero.

## Telas

- Edite `design/`. `public/quadros/` e `src/gerado/` são refeitos a cada `npm run telas`.
- Mudou a aparência de uma tela: rode `npm run telas` e depois `npm run miniaturas`.
- Link sem destino usa `href="#"`, que o gerador transforma em texto que não navega. Endereço `sofaiptv.com.br`, loja e WhatsApp entram assim.

## Dados de demonstração

Filmes e séries são reais. O resto é inventado: canais, clientes, números, chaves e códigos de TV, e-mails em `example.com` e telefones com DDD 00. Dado pessoal fica fora dos arquivos, menos o titular da licença.

## Demonstração

- Página não conhece SQL nem PGlite: chama `src/lib/dados`, uma função por operação, com o nome da função do banco. Leitura usa `useDados`; botão que grava usa `useAcao`, que segura o clique duplo.
- "Hoje" vem do banco (`usePainel().hoje`), nunca de `new Date()`.
- Recusa do banco chega à página como `Recusa`, com a frase pronta. Regra nova no banco pede a frase em `src/lib/dados/recusas.ts`.
- `/` e `/site` não podem baixar o banco, e `tests/demonstracao.spec.ts` confere. Componente deles não importa `@/lib/dados`, e link da página inicial para a demonstração leva `prefetch={false}`.
- Mudou `supabase/`: rode `npm run banco`.
- O Pix nunca forma um código válido, e nenhum botão abre o WhatsApp nem manda dado para fora.

## TMDB

- `API_LEITURA_TMDB` é lida só por `scripts/gerar-telas.mjs`. O valor fica fora de log, de arquivo e do navegador.
- Imagem do TMDB entra como endereço `https://image.tmdb.org/t/p/`, e o arquivo fica fora do repositório. Por isso as miniaturas versionadas têm a capa genérica.
- Tudo funciona sem a chave, com a capa genérica. O CI roda assim.
- Título novo em `design/titulos.json` leva o id conferido em themoviedb.org, com nome, tipo e ano: há homônimos.
- Página que mostra imagem do TMDB traz os créditos de `src/components/vitrine/rodape.tsx`. Página que vende usa a capa genérica, porque uso comercial pede contrato.

## Armadilhas

- `<Image fill>` com `width` ou `height` no `style` passa no build e dá erro 500 em desenvolvimento. Posicione um elemento em volta.
- `color-mix(in oklch, ...)` com cor quase cinza sai diferente no otimizador de CSS e no navegador. Use a cor pronta, calculada por `misturar()` em `scripts/telas/cores.js`.
- `inline-flex` do `Botao` vence `hidden`. Para esconder no celular, use `max-sm:hidden`.
- As telas abrem em iframe da própria origem, então `next.config.ts` precisa de `frame-ancestors 'self'`.
