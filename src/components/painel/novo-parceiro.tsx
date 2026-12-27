"use client";

import { Check, CircleCheck, ScanLine } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { Exemplo } from "@/components/demonstracao/exemplo";
import { Cabecalho } from "@/components/painel/cabecalho";
import { CamposDoCupom, type Condicoes, lerCondicoes } from "@/components/painel/campos-do-cupom";
import { ConvitePronto } from "@/components/painel/convite-pronto";
import { EsperaDoPainel } from "@/components/painel/moldura";
import { Pessoa } from "@/components/painel/pessoa";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Nota } from "@/components/ui/nota";
import {
  ajustes,
  type ConviteCriado,
  cadastrar_parceiro,
  type Interessado,
  interessados,
  type NovoParceiro as Novo,
  type PlanoDoPainel,
  planos,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { digitarCelular } from "@/lib/formatos";

type Inicio = {
  padrao: Condicoes;
  planos: PlanoDoPainel[];
  quem: Interessado | undefined;
};

export function NovoParceiro() {
  const interessado = useSearchParams().get("interessado");
  // O que já foi carregado fica: depois de cadastrar, o interessado sai da lista e o formulário também.
  const [pronto, setPronto] = useState<{ convite: ConviteCriado; novo: Novo } | null>(null);
  const consulta = useDados<Inicio>(`novo-parceiro:${interessado}`, async () => {
    const [a, p, todos] = await Promise.all([
      ajustes(),
      planos(),
      interessado ? interessados() : [],
    ]);
    return {
      padrao: { desconto: `${a.desconto_padrao}`, bonus: `${a.bonus_padrao}`, ativo: true },
      planos: p,
      quem: todos.find((i) => i.id === interessado && i.situacao !== "virou_parceiro"),
    };
  });
  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Parceiros"
        texto="Cada parceiro tem um cupom: o cliente ganha desconto e o parceiro ganha bônus."
      />
      <Cartao aria-labelledby="novo" className="w-full max-w-2xl sm:p-7">
        {pronto ? (
          <Cadastrado {...pronto} />
        ) : (
          <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
            {(inicio) => (
              <Formulario
                inicio={inicio}
                aoCadastrar={(convite, novo) => {
                  setPronto({ convite, novo });
                  scrollTo({ top: 0 });
                }}
              />
            )}
          </Carregado>
        )}
      </Cartao>
    </div>
  );
}

const EXEMPLO = { nome: "Fernanda R.", whatsapp: "(00) 90000-0202", cupom: "FER10" };

function Formulario({
  inicio,
  aoCadastrar,
}: {
  inicio: Inicio;
  aoCadastrar: (convite: ConviteCriado, novo: Novo) => void;
}) {
  const [nome, setNome] = useState(inicio.quem?.nome ?? "");
  const [whatsapp, setWhatsapp] = useState(digitarCelular(inicio.quem?.whatsapp ?? ""));
  const [cupom, setCupom] = useState("");
  const [condicoes, setCondicoes] = useState(inicio.padrao);
  const [{ fazendo, erro }, cadastrar] = useAcao(async () => {
    const novo: Novo = {
      nome: nome.trim(),
      whatsapp: whatsapp.replace(/\D/g, ""),
      cupom: cupom.trim(),
      ...lerCondicoes(condicoes),
      interessado: inicio.quem?.id,
    };
    aoCadastrar(await cadastrar_parceiro(novo), novo);
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(evento: FormEvent) => {
        evento.preventDefault();
        cadastrar();
      }}
    >
      <div className="flex flex-col gap-1">
        <h2 id="novo" className="text-secao font-bold">
          Novo parceiro
        </h2>
        <p className="text-corpo text-apoio">
          Quem usa o cupom ganha desconto. O parceiro ganha bônus a cada pagamento que você
          confirmar.
        </p>
      </div>
      {!inicio.quem && (
        <Exemplo
          aoPreencher={() => {
            setNome(EXEMPLO.nome);
            setWhatsapp(EXEMPLO.whatsapp);
            setCupom(EXEMPLO.cupom);
            setCondicoes((antes) => ({ ...antes, bonus: "15" }));
          }}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          rotulo="Nome do parceiro"
          placeholder="Como ele aparece para o cliente"
          autoComplete="off"
          maxLength={80}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <Campo
          rotulo="WhatsApp"
          placeholder="(00) 00000-0000"
          inputMode="tel"
          autoComplete="off"
          value={whatsapp}
          onChange={(e) => setWhatsapp(digitarCelular(e.target.value))}
        />
      </div>
      <Nota icone={ScanLine}>
        A chave Pix é o próprio parceiro que cadastra, no painel dele. Você só copia na hora de
        pagar o saque.
      </Nota>
      <Campo
        rotulo="Código do cupom"
        placeholder="FER10"
        ajuda="Só letras e números. É o que o cliente digita na hora de pagar."
        autoComplete="off"
        spellCheck={false}
        maxLength={20}
        value={cupom}
        onChange={(e) => setCupom(e.target.value.toUpperCase())}
      />
      <CamposDoCupom valor={condicoes} aoMudar={setCondicoes} planos={inicio.planos} />
      <Nota>
        O cupom vale na primeira compra de cada TV. O bônus entra quando você confirma o pagamento e
        pode ser sacado 10 dias depois.
      </Nota>
      <Recusado erro={erro} />
      <div className="flex justify-end gap-3 max-sm:flex-col-reverse">
        <BotaoLink href="/painel/parceiros">Cancelar</BotaoLink>
        <Botao type="submit" variante="principal" disabled={fazendo}>
          <Check aria-hidden="true" className="size-4.5" />
          {fazendo ? "Cadastrando" : "Cadastrar parceiro"}
        </Botao>
      </div>
    </form>
  );
}

const Cadastrado = ({ convite, novo }: { convite: ConviteCriado; novo: Novo }) => (
  <div className="flex flex-col gap-5" role="status">
    <div className="flex items-start gap-4">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-8 shrink-0 text-certo" />
      <div>
        <h2 id="novo" className="text-secao font-bold">
          Parceiro cadastrado
        </h2>
        <p className="text-corpo text-apoio">
          Agora envie o link para {novo.nome} criar a senha e entrar no painel.
        </p>
      </div>
    </div>
    <Pessoa {...novo} />
    <ConvitePronto convite={convite} parceiro={novo} />
    <BotaoLink href="/painel/parceiros">Concluir</BotaoLink>
  </div>
);
