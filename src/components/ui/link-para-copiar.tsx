import { BotaoCopiar } from "@/components/ui/botao-copiar";

/** Endereço escrito por inteiro, com o botão de copiar ao lado (embaixo, no celular). */
export function LinkParaCopiar({
  rotulo,
  escrito,
  completo,
}: {
  rotulo: string;
  escrito: string;
  completo: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-corpo text-apoio">{rotulo}</p>
      <div className="flex gap-2.5 max-sm:flex-col">
        <p className="flex min-h-11 min-w-0 flex-1 items-center rounded-cartao border border-borda bg-rebaixado px-3.5 py-2 font-mono text-corpo break-all text-forte">
          {escrito}
        </p>
        <BotaoCopiar texto={completo}>Copiar link</BotaoCopiar>
      </div>
    </div>
  );
}
