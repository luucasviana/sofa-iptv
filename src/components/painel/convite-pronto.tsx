"use client";

import { BotaoWhatsapp } from "@/components/demonstracao/mensagem-whatsapp";
import { BotaoLink } from "@/components/ui/botao";
import { LinkParaCopiar } from "@/components/ui/link-para-copiar";
import { Nota } from "@/components/ui/nota";
import type { ConviteCriado } from "@/lib/dados";
import { linkDoConvite } from "@/lib/enderecos";
import { data } from "@/lib/formatos";

/** Link que o parceiro abre para criar a senha. O código só aparece aqui, uma vez: o banco guarda um resumo dele. */
export function ConvitePronto({
  convite,
  parceiro,
}: {
  convite: ConviteCriado;
  parceiro: { nome: string; whatsapp: string };
}) {
  const link = linkDoConvite(convite.convite);
  return (
    <div className="flex flex-col gap-4">
      <LinkParaCopiar rotulo="Link de acesso" {...link} />
      <p className="text-mini text-apoio">
        Vale até {data(convite.expira_em)} e funciona uma vez só. Copie agora: ele não aparece de
        novo.
      </p>
      <Nota>
        Quem abre o link cria a própria senha e já vê as vendas. A chave Pix também é cadastrada lá,
        pelo parceiro.
      </Nota>
      <div className="flex flex-wrap gap-3 max-sm:flex-col">
        <BotaoWhatsapp
          variante="principal"
          para={parceiro}
          mensagem={`Olá, ${parceiro.nome}! Este é o seu link para entrar no painel de parceiro do SofáIPTV: ${link.completo}. Ele vale até ${data(convite.expira_em)} e funciona uma vez só.`}
        >
          Enviar pelo WhatsApp
        </BotaoWhatsapp>
        <BotaoLink href={`/convite/${convite.convite}`}>Abrir como o parceiro</BotaoLink>
      </div>
    </div>
  );
}
