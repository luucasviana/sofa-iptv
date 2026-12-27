import { contar, dataCurta } from "@/lib/formatos";

/** Colunas por dia. Tem a mesma informação em tabela para quem não vê o desenho. */
export function GraficoDias({ dias }: { dias: { dia: string; vendas: number }[] }) {
  const maior = Math.max(...dias.map((d) => d.vendas), 1);
  const topo = maior <= 4 ? 4 : Math.ceil(maior / 4) * 4;
  const melhor = dias.findIndex((d) => d.vendas === maior);
  // Até 5 datas embaixo, sempre com a mesma distância entre elas.
  const passo = Math.max(1, Math.ceil(dias.length / 4.5));
  return (
    <div aria-hidden="true" className="grid grid-cols-[1.75rem_1fr] text-mini text-discreto">
      <div className="relative h-46">
        {[0, 1, 2, 3, 4].map((linha) => (
          <span
            key={linha}
            className="absolute right-2.5 translate-y-1/2"
            style={{ bottom: `${linha * 25}%` }}
          >
            {(topo / 4) * linha}
          </span>
        ))}
      </div>
      <div className="relative h-46 border-b border-borda">
        {[1, 2, 3, 4].map((linha) => (
          <span
            key={linha}
            className="absolute inset-x-0 border-t border-borda-suave"
            style={{ bottom: `${linha * 25}%` }}
          />
        ))}
        <div className="absolute inset-0 flex items-end">
          {dias.map(({ dia, vendas }, i) => (
            <span
              key={dia}
              title={`${dataCurta(dia)}: ${contar(vendas, "venda", "vendas")}`}
              className="flex h-full flex-1 items-end justify-center hover:bg-borda-suave"
            >
              <span
                className="relative w-3/5 max-w-10 rounded-t-botao bg-principal"
                style={{ height: `${(vendas / topo) * 100}%` }}
              >
                {i === melhor && vendas > 0 && (
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-0.5 font-bold text-forte">
                    {vendas}
                  </span>
                )}
              </span>
            </span>
          ))}
        </div>
      </div>
      <span />
      <div className="relative h-7">
        {dias.map(({ dia }, i) =>
          i % passo === 0 ? (
            <span
              key={dia}
              className="absolute top-2 -translate-x-1/2"
              style={{ left: `${((i + 0.5) / dias.length) * 100}%` }}
            >
              {dataCurta(dia)}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}
