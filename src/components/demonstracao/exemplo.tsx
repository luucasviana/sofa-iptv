import { Botao } from "@/components/ui/botao";
import { Nota } from "@/components/ui/nota";

/** Pede dados inventados e oferece um exemplo pronto. */
export function Exemplo({ aoPreencher }: { aoPreencher: () => void }) {
  return (
    <Nota>
      <p>Não digite dados reais. O que você escrever fica só neste navegador.</p>
      <Botao variante="discreto" className="-ml-3 px-3" onClick={aoPreencher}>
        Preencher com um exemplo
      </Botao>
    </Nota>
  );
}
