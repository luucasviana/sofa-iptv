"use client";

import { Check, LoaderCircle, PackageX } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { EsperaDoFormulario } from "@/components/cliente/com-tv";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { EntrarComo } from "@/components/demonstracao/entrar-como";
import { Resultado } from "@/components/demonstracao/resultado";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { BotaoCopiar } from "@/components/ui/botao-copiar";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Ficha } from "@/components/ui/ficha";
import { Nota } from "@/components/ui/nota";
import { Andamento } from "@/components/ui/passos";
import { QrDeMentira } from "@/components/ui/qr-de-mentira";
import { avisar_pagamento, type PedidoDoCliente, type Tv, ver_pedido } from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { data, dataHora, reais } from "@/lib/formatos";

/** O pedido mais recente da TV, em qualquer ponto do caminho. Muda sozinho quando o dono confirma. */
export function PaginaDoPix({ tv }: { tv: Tv }) {
  const pedido = useDados(`pedido:${tv.codigo}`, () => ver_pedido(tv));
  if (pedido.erro?.codigo === "pedido_nao_encontrado") {
    return <SemPedido titulo="Esta TV ainda não tem pedido" />;
  }
  return (
    <Carregado consulta={pedido} espera={<EsperaDoFormulario />}>
      {(dados) => {
        if (dados.situacao === "confirmado") return <Confirmado pedido={dados} />;
        if (dados.situacao === "cancelado") {
          return <SemPedido titulo={`O pedido nº ${dados.numero} foi cancelado`} />;
        }
        return dados.avisou_em ? <Aguardando pedido={dados} /> : <Pagar tv={tv} pedido={dados} />;
      }}
    </Carregado>
  );
}

const SemPedido = ({ titulo }: { titulo: string }) => (
  <>
    <h1 className="sr-only">Pagamento</h1>
    <EstadoVazio
      icone={PackageX}
      titulo={titulo}
      acao={
        <BotaoLink variante="principal" href="/assinar" className="mt-2">
          Escolher um plano
        </BotaoLink>
      }
    >
      Para assinar, escolha um plano e gere um Pix novo.
    </EstadoVazio>
  </>
);

const comCupom = ({ nome, cupom }: PedidoDoCliente) =>
  `${nome}${cupom ? ` com cupom ${cupom}` : ""}`;

function Pagar({ tv, pedido }: { tv: Tv; pedido: PedidoDoCliente }) {
  const [{ fazendo, erro }, avisar] = useAcao(async () => {
    await avisar_pagamento(tv, pedido.numero);
    scrollTo({ top: 0 });
  });
  // Não começa como um código Pix (000201...), então nenhum banco aceita.
  const codigo = `DEMONSTRACAO-SEM-VALOR-PEDIDO-${pedido.numero}-NAO-PAGUE`;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start gap-3">
        <h1>
          <span className="block text-corpo font-normal text-apoio">
            SofáIPTV · Plano {pedido.nome}
            {pedido.cupom && ` · cupom ${pedido.cupom}`}
          </span>
          <span className="text-chamada font-bold tracking-tight">
            {reais(pedido.total_centavos)}
          </span>
        </h1>
        <p className="flex items-center gap-2.5 rounded-pilula bg-principal-fundo px-3.5 py-1.5 text-mini font-semibold text-forte">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-principal" />
          Pedido nº {pedido.numero} · aguardando pagamento
        </p>
      </div>
      <Nota destaque>
        <strong className="font-semibold text-forte">Este Pix é de mentira.</strong> O código e o
        desenho abaixo não funcionam em nenhum banco. Para seguir, toque em Já fiz o Pix.
      </Nota>
      <div className="flex flex-col gap-3">
        <BotaoCopiar variante="principal" grande texto={codigo}>
          Copiar código de demonstração
        </BotaoCopiar>
        <p className="text-corpo text-apoio">
          No app de verdade, o cliente abre o banco, escolhe{" "}
          <strong className="font-semibold text-texto">Pix copia e cola</strong> e cola o código.
        </p>
      </div>
      <p className="flex items-center gap-3 text-mini text-discreto before:h-px before:flex-1 before:bg-borda after:h-px after:flex-1 after:bg-borda">
        ou pague de outro aparelho
      </p>
      <div className="mx-auto w-full max-w-56">
        <QrDeMentira semente={`pedido-${pedido.numero}`} />
      </div>
      <p className="rounded-cartao border border-borda bg-superficie p-4 text-corpo">
        Depois de pagar, toque em <strong className="font-semibold text-forte">Já fiz o Pix</strong>
        . A TV libera sozinha assim que confirmarmos o pagamento.
      </p>
      <Recusado erro={erro} />
      <Botao grande disabled={fazendo} onClick={() => avisar()}>
        <Check aria-hidden="true" className="size-5" />
        Já fiz o Pix
      </Botao>
    </div>
  );
}

/** O próximo passo da demonstração, que na vida real é de outra pessoa. */
const Proximo = ({
  quem,
  destino,
  children,
  botao,
}: Pick<ComponentProps<typeof EntrarComo>, "quem" | "destino"> & {
  children: ReactNode;
  botao: string;
}) => (
  <Nota destaque>
    <p>{children}</p>
    <EntrarComo quem={quem} destino={destino} className="mt-3 mb-1">
      {botao}
    </EntrarComo>
  </Nota>
);

function Aguardando({ pedido }: { pedido: PedidoDoCliente }) {
  return (
    <Resultado
      tipo="espera"
      titulo="Recebemos o seu aviso"
      texto="Agora vamos conferir o seu Pix. Assim que o pagamento for confirmado, a TV libera sozinha."
    >
      <Andamento
        etapas={[
          { titulo: "Plano escolhido", detalhe: comCupom(pedido), situacao: "feita" },
          {
            titulo: "Pix gerado",
            detalhe: `Pedido nº ${pedido.numero} · ${reais(pedido.total_centavos)}`,
            situacao: "feita",
          },
          {
            titulo: "Você avisou que pagou",
            detalhe: pedido.avisou_em ? dataHora(pedido.avisou_em) : "",
            situacao: "feita",
          },
          {
            titulo: "Confirmação do pagamento",
            detalhe: "Estamos conferindo o seu Pix",
            situacao: "agora",
          },
          { titulo: "TV liberada", detalhe: `Aparelho ${pedido.codigo}`, situacao: "depois" },
        ]}
      />
      <Proximo
        quem="dono"
        destino={`/painel/pedidos?pedido=${pedido.numero}`}
        botao="Entrar como dono e confirmar"
      >
        Agora é a vez do dono. Na demonstração, você também faz o papel dele: confirme o pedido nº{" "}
        {pedido.numero} no painel.
      </Proximo>
      <p className="text-center text-mini text-discreto">
        Pode fechar esta página. Ela muda sozinha quando o pagamento for confirmado.
      </p>
    </Resultado>
  );
}

function Confirmado({ pedido }: { pedido: PedidoDoCliente }) {
  return (
    <Resultado
      tipo="feito"
      titulo="Pagamento confirmado!"
      texto="Sua TV já está liberada. Pode voltar para ela e começar a assistir."
    >
      <Ficha
        dados={[
          { rotulo: "Plano", valor: pedido.nome },
          ...(pedido.cupom
            ? [{ rotulo: "Cupom", valor: `${pedido.cupom} (${pedido.desconto_pct}%)` }]
            : []),
          { rotulo: "Valor pago", valor: reais(pedido.total_centavos) },
          {
            rotulo: "Válido até",
            valor: pedido.valido_ate ? data(pedido.valido_ate) : "Sem data de fim",
          },
          { rotulo: "Aparelho", valor: pedido.codigo },
        ]}
      />
      <BotaoLink grande variante="principal" href="/tv">
        Voltar para a TV
      </BotaoLink>
      {pedido.cupom && (
        <Proximo quem={{ cupom: pedido.cupom }} botao="Entrar como parceiro e ver o bônus">
          O cupom {pedido.cupom} acabou de render um bônus. Veja a venda no painel de quem indicou.
        </Proximo>
      )}
      <p className="text-center text-mini text-discreto">
        No app de verdade, o recibo chega no e-mail do cliente.
      </p>
    </Resultado>
  );
}
