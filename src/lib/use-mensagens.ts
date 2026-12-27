"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";

type Mensagem =
  | { origem: "sofaiptv"; tipo: "abrir"; slug: string }
  | { origem: "sofaiptv"; tipo: "tecla"; tecla: string };

/** Escuta o que a tela dentro do iframe avisa (ver scripts/telas/quadro.js). */
export function useMensagens(
  moldura: RefObject<HTMLIFrameElement | null>,
  aoReceber: (mensagem: Mensagem) => void,
) {
  const receber = useEffectEvent((evento: MessageEvent) => {
    if (evento.origin !== location.origin) return;
    if (!moldura.current || evento.source !== moldura.current.contentWindow) return;
    if (evento.data?.origem === "sofaiptv") aoReceber(evento.data);
  });

  useEffect(() => {
    const ouvir = (evento: MessageEvent) => receber(evento);
    addEventListener("message", ouvir);
    return () => removeEventListener("message", ouvir);
  }, []);
}
