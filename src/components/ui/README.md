# Design system

Fonte única dos componentes de interface deste projeto. Tela não desenha botão, campo, selo, estado vazio nem painel: importa daqui.

## Regras

1. Tela e componente de feature só usam o que está nesta pasta e os tokens do `@theme` de `globals.css`.
2. Não achou o que precisa? Estenda um componente daqui (variante ou prop) ou crie um novo aqui, no mesmo commit da tela. Nunca `<button>`, `<input>`, `<select>` ou `<textarea>` soltos na tela.
3. Na segunda vez que o mesmo conjunto de classes aparece, ele vira componente ou variante aqui. `node scripts/ds-check.mjs --report` lista os repetidos.
4. Tamanho de fonte, cor e camada global são tokens. Valor novo entra no `@theme`, com nome, e não na tela.
5. Um conceito, um componente. Antes de criar, procure no catálogo abaixo um que já faça o papel.
6. Exceção legítima leva `ds-allow: <regra> <motivo>` na linha de cima. Sem motivo, a verificação falha.

## Como conferir

```bash
node scripts/ds-check.mjs            # confere tudo, com limite zero (npm run ds)
node scripts/ds-check.mjs --catalog  # regrava o catálogo abaixo depois de criar ou remover componente
node scripts/ds-check.mjs --report docs/design-system-audit.md
```

## Catálogo

<!-- ds-catalog:start (gerado por ds-check --catalog; não edite à mão) -->

| Módulo | Exports |
|---|---|
| `abas.tsx` | Abas, Alternador, AlternadorLinks |
| `aviso.tsx` | Aviso |
| `botao.tsx` | Botao, BotaoLink |
| `campo.tsx` | AreaTexto, Campo, Selecao |
| `cartao.tsx` | Cartao |
| `chip.tsx` | Chip |
| `dialogo.tsx` | Dialogo |
| `esqueleto.tsx` | Esqueleto |
| `estado-vazio.tsx` | EstadoVazio |
| `linha-lista.tsx` | LinhaLista |
| `marca.tsx` | Marca |
| `miniatura.tsx` | Miniatura |
| `moldura-tv.tsx` | MolduraTv |
| `selo.tsx` | Selo |
| `tabela.tsx` | Tabela |

<!-- ds-catalog:end -->
