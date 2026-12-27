import { ChevronLeft, ChevronRight } from "lucide-react";
import { Botao } from "@/components/ui/botao";

/** Rodapé de lista: quantos aparecem e os botões de página, que começa em 0. */
export function Paginacao({
  pagina,
  porPagina,
  total,
  texto,
  aoMudar,
}: {
  pagina: number;
  porPagina: number;
  total: number;
  /** O que está sendo contado: "pedidos confirmados". */
  texto: string;
  aoMudar: (pagina: number) => void;
}) {
  const primeiro = Math.min(total, pagina * porPagina + 1);
  const ultimo = Math.min(total, (pagina + 1) * porPagina);
  const mostrando = pagina === 0 ? `${ultimo}` : `${primeiro} a ${ultimo}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-corpo text-apoio" aria-live="polite">
        Mostrando {mostrando} de {total} {texto}
      </p>
      {total > porPagina && (
        <div className="flex gap-2">
          <Botao disabled={pagina === 0} onClick={() => aoMudar(pagina - 1)}>
            <ChevronLeft aria-hidden="true" className="size-4.5" />
            Anterior
          </Botao>
          <Botao disabled={ultimo >= total} onClick={() => aoMudar(pagina + 1)}>
            Próxima
            <ChevronRight aria-hidden="true" className="size-4.5" />
          </Botao>
        </div>
      )}
    </div>
  );
}
