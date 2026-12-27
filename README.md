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

## Banco de dados

A vitrine não usa banco. Ele é a base da parte web, em construção: as migrations ficam em `supabase/migrations/`, para um projeto do [Supabase](https://supabase.com).

```bash
npm run test:db
```

O comando aplica as migrations num Postgres em memória, sem instalar nada, e confere as regras de dinheiro e de acesso com pgTAP. Depois põe os dados de exemplo e confere se os números das telas saem do banco.

### Aplicar no seu Supabase

1. Crie um projeto no Supabase e ligue esta pasta a ele: `npx supabase link --project-ref SEU_PROJETO`.
2. Aplique as migrations: `npx supabase db push`. Para uma demonstração, use `npx supabase db push --include-seed`.
3. No painel do Supabase, em Authentication, ligue a entrada por telefone (Phone) e desligue o cadastro de novos usuários.

O `supabase/seed.sql` só entra em banco vazio. Ele também fixa o relógio do banco em 03/12/2026, a data das telas, para os números não mudarem com o tempo. **Não use o seed num banco de verdade.**

### Criar o acesso do dono

O dono entra com celular e senha, e nenhum acesso vem pronto. Crie o usuário com a chave secreta do projeto, num terminal só seu:

```bash
curl "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/admin/users" \
  -H "apikey: $SUPABASE_SECRET_KEY" -H "Content-Type: application/json" \
  -d '{"phone": "+55DDDNUMERO", "password": "SUA_SENHA", "phone_confirm": true}'
```

Depois, no SQL Editor do Supabase, diga que ele é o dono. O número vai só com dígitos, começando por 55:

```sql
insert into public.donos (usuario_id)
select id from auth.users where phone = '55DDDNUMERO';
```

O parceiro não passa por aqui: o dono cadastra no painel e envia um convite, que vale 7 dias e uma vez só.

### Variáveis

Ficam em `.env.local` e serão usadas pela parte web. A vitrine e o `test:db` não precisam delas.

| Variável                               | Para que serve                                                                    |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Endereço do projeto                                                               |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública. Sozinha, só chama as funções do visitante                          |
| `SUPABASE_SECRET_KEY`                  | Só no servidor: cria o usuário do parceiro que aceita o convite                   |
| `CHAVE_DAS_LISTAS`                     | Só no servidor: cifra a lista de cada cliente. Se ela se perder, as listas também |

### Tabelas

| Tabela         | O que guarda                                                                              |
| -------------- | ----------------------------------------------------------------------------------------- |
| `planos`       | Mensal, Anual e Vitalício, com o preço de hoje                                            |
| `ajustes`      | O que o dono muda em Ajustes: teste grátis, porcentagens padrão, atendimento e Pix        |
| `donos`        | Quem administra                                                                           |
| `aparelhos`    | Cada TV, pelo código. A chave fica só como resumo (hash), e o teste grátis começa uma vez |
| `listas`       | A lista de IPTV da TV, cifrada pelo servidor (AES-256-GCM, no formato `iv.selo.texto`)    |
| `pedidos`      | Cada compra, com preço, desconto e bônus copiados na hora e calculados pelo banco         |
| `assinaturas`  | Os períodos em que a TV fica liberada                                                     |
| `parceiros`    | Cupom, porcentagens e a chave Pix, que só o parceiro muda                                 |
| `convites`     | Links de primeiro acesso do parceiro, só como resumo                                      |
| `saques`       | Pedidos de saque do bônus e o que já foi pago                                             |
| `interessados` | Quem preencheu "Quero ser parceiro"                                                       |

Dinheiro é sempre em centavos. A TV e o site não leem tabela nenhuma: chamam funções que conferem o código e a chave da TV. O dono e o parceiro leem só o que as regras de acesso (RLS) deixam.

## Ferramentas

Next.js, React, TypeScript e Tailwind CSS. O Biome cuida do estilo do código e o Playwright dos testes.

## Créditos

As capas e as informações de filmes e séries vêm do TMDB. This product uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.

## Licença

[MIT](LICENSE)
