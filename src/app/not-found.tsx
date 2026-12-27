import { Tv } from "lucide-react";
import { BotaoLink } from "@/components/ui/botao";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Topo } from "@/components/vitrine/topo";

export default function NaoEncontrada() {
  return (
    <>
      <Topo />
      <main className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="sr-only">Página não encontrada</h1>
        <EstadoVazio
          icone={Tv}
          titulo="Esta página não existe"
          acao={
            <BotaoLink variante="principal" href="/#telas" className="mt-2">
              Ver as telas
            </BotaoLink>
          }
        >
          O endereço pode ter mudado. Todas as telas estão na página inicial.
        </EstadoVazio>
      </main>
    </>
  );
}
