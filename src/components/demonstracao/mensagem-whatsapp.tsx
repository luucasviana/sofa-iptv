"use client";

import { MessageCircle } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Botao } from "@/components/ui/botao";
import { BotaoCopiar } from "@/components/ui/botao-copiar";
import { Dialogo } from "@/components/ui/dialogo";
import { celular } from "@/lib/formatos";

/** Botão que abriria o WhatsApp. Na demonstração, mostra a mensagem em vez de enviar. */
export function BotaoWhatsapp({
  para,
  mensagem,
  children,
  aoCopiar,
  ...resto
}: Omit<ComponentProps<typeof Botao>, "onClick"> & {
  /** Vazio quando a pessoa escolhe o contato. */
  para?: { nome: string; whatsapp: string };
  mensagem: string;
  children: ReactNode;
  /** O mais perto de "enviou" que a demonstração chega. */
  aoCopiar?: () => void;
}) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Botao {...resto} onClick={() => setAberta(true)}>
        <MessageCircle aria-hidden="true" className="size-4.5" />
        {children}
      </Botao>
      <Dialogo
        aberto={aberta}
        titulo="Mensagem do WhatsApp"
        aoFechar={() => setAberta(false)}
        acoes={
          <>
            <Botao onClick={() => setAberta(false)}>Fechar</Botao>
            <BotaoCopiar texto={mensagem} aoCopiar={aoCopiar}>
              Copiar mensagem
            </BotaoCopiar>
          </>
        }
      >
        <div className="flex flex-col gap-3 text-left text-corpo font-normal whitespace-normal">
          <p>
            {para ? `Para ${para.nome}, ${celular(para.whatsapp)}. ` : ""}Nesta demonstração o
            WhatsApp não abre e nada é enviado.
          </p>
          <blockquote className="rounded-cartao border border-borda bg-rebaixado p-4 break-words text-forte">
            {mensagem}
          </blockquote>
        </div>
      </Dialogo>
    </>
  );
}
