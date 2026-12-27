"use client";

import { Check, Copy } from "lucide-react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { Botao } from "@/components/ui/botao";

/** Copia um texto e confirma no próprio botão por alguns segundos. */
export function BotaoCopiar({
  texto,
  children,
  aoCopiar,
  ...resto
}: Omit<ComponentProps<typeof Botao>, "onClick"> & { texto: string; aoCopiar?: () => void }) {
  const [resposta, setResposta] = useState<"certo" | "errado" | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(relogio.current), []);

  async function copiar() {
    clearTimeout(relogio.current);
    try {
      await navigator.clipboard.writeText(texto);
      setResposta("certo");
      aoCopiar?.();
    } catch {
      setResposta("errado");
    }
    relogio.current = setTimeout(() => setResposta(null), 2500);
  }

  const Icone = resposta === "certo" ? Check : Copy;
  return (
    <Botao onClick={copiar} {...resto}>
      <Icone aria-hidden="true" className="size-4.5" />
      <span aria-live="polite">
        {resposta === "certo"
          ? "Copiado"
          : resposta === "errado"
            ? "Não deu para copiar"
            : children}
      </span>
    </Botao>
  );
}
