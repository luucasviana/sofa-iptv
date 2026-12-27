"use client";

import { Check, CircleDollarSign } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { EsperaDoFormulario } from "@/components/cliente/com-tv";
import { Titulo } from "@/components/cliente/moldura";
import { CartaoDaTv } from "@/components/cliente/tv";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { Exemplo } from "@/components/demonstracao/exemplo";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Esqueleto } from "@/components/ui/esqueleto";
import { LinkTexto } from "@/components/ui/link-texto";
import { Opcao } from "@/components/ui/opcao";
import {
  type Compra,
  calcular_compra,
  criar_pedido,
  type Ofertas,
  ofertas,
  type Plano,
  type Recusa,
  type Tv,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { guardar, lerMemoria } from "@/lib/demonstracao/memoria";
import { data, digitarCelular, reais } from "@/lib/formatos";
import { DURACAO } from "@/lib/planos";

const EXEMPLO = {
  nome: "Cliente de Exemplo",
  email: "cliente@example.com",
  whatsapp: "(00) 90000-0300",
};
const VAZIO: typeof EXEMPLO = { nome: "", email: "", whatsapp: "" };

const ERRO_DO_CAMPO: Record<string, keyof typeof EXEMPLO> = {
  nome_invalido: "nome",
  email_invalido: "email",
  whatsapp_invalido: "whatsapp",
};

const ehDoCupom = (erro: Recusa | null) => Boolean(erro?.codigo.startsWith("cupom_"));

export function Checkout({ tv }: { tv: Tv }) {
  const oferta = useDados("ofertas", ofertas);
  return (
    <Carregado consulta={oferta} espera={<EsperaDoFormulario />}>
      {(dados) => <Formulario key={tv.codigo} tv={tv} oferta={dados} />}
    </Carregado>
  );
}

function Formulario({ tv, oferta }: { tv: Tv; oferta: Ofertas }) {
  const router = useRouter();
  const destaque = oferta.planos.find((p) => p.destaque) ?? oferta.planos[0];
  const [escolhido, setPlano] = useState<Plano | undefined>(destaque?.codigo);
  const plano = oferta.planos.some((p) => p.codigo === escolhido) ? escolhido : destaque?.codigo;
  const [doLink] = useState(() => lerMemoria().cupom);
  const [cupom, setCupom] = useState(doLink?.cupom ?? null);
  const [quem, setQuem] = useState(VAZIO);

  const compra = useDados(plano ? `compra:${tv.codigo}:${plano}:${cupom}` : null, () =>
    calcular_compra(tv, plano as Plano, cupom),
  );
  const [{ fazendo, erro }, pagar] = useAcao(async () => {
    if (!plano) return;
    await criar_pedido(tv, plano, quem, cupom);
    router.push("/assinar/pix");
  });

  const campoErrado = erro && ERRO_DO_CAMPO[erro.codigo];
  const ligar = (campo: keyof typeof EXEMPLO) => ({
    value: quem[campo],
    autoComplete: "off",
    erro: campoErrado === campo ? erro?.message : undefined,
    onChange: (e: { target: { value: string } }) => {
      const valor = campo === "whatsapp" ? digitarCelular(e.target.value) : e.target.value;
      setQuem((atual) => ({ ...atual, [campo]: valor }));
    },
  });

  function trocarCupom(novo: string | null) {
    setCupom(novo);
    if (!novo) guardar({ cupom: null });
  }

  const recusaDaCompra = compra.erro && !ehDoCupom(compra.erro) ? compra.erro : null;

  return (
    <form
      noValidate
      onSubmit={(evento: FormEvent) => {
        evento.preventDefault();
        pagar();
      }}
      className="grid gap-7 lg:grid-cols-[1.2fr_1fr] lg:items-start lg:gap-12"
    >
      <div className="flex flex-col gap-7">
        <Titulo texto="Escolha o plano e pague com Pix. A TV é liberada assim que o pagamento for confirmado.">
          Assinar o SofáIPTV
        </Titulo>
        <CartaoDaTv rotulo="Aparelho" tv={tv}>
          <LinkTexto href="/lista">Usar outra TV</LinkTexto>
        </CartaoDaTv>

        <fieldset className="flex flex-col gap-4">
          <legend className="mb-3 font-semibold text-forte">Plano</legend>
          {oferta.planos.map((p) => (
            <Opcao
              key={p.codigo}
              name="plano"
              titulo={p.nome}
              detalhe={
                p.por_mes_centavos
                  ? `Equivale a ${reais(p.por_mes_centavos)} por mês`
                  : DURACAO[p.codigo]
              }
              lado={reais(p.preco_centavos)}
              selo={p.destaque ? "Mais vantajoso" : undefined}
              checked={plano === p.codigo}
              onChange={() => setPlano(p.codigo)}
            />
          ))}
        </fieldset>

        <section aria-labelledby="forma" className="flex flex-col gap-3">
          <h2 id="forma" className="font-semibold">
            Forma de pagamento
          </h2>
          <div className="flex items-center gap-3.5 rounded-cartao border border-principal bg-principal-fundo px-4 py-3">
            <CircleDollarSign aria-hidden="true" className="size-6 shrink-0 text-principal" />
            <div className="flex-1">
              <p className="font-semibold text-forte">Pix</p>
              <p className="text-mini text-apoio">TV liberada após a confirmação</p>
            </div>
            <Check aria-hidden="true" className="size-5 shrink-0 text-principal" />
          </div>
        </section>

        <section aria-labelledby="dados" className="flex flex-col gap-4">
          <h2 id="dados" className="font-semibold">
            Seus dados
          </h2>
          <Exemplo aoPreencher={() => setQuem(EXEMPLO)} />
          <Campo
            rotulo="Nome de quem vai fazer o Pix"
            placeholder="Como aparece no banco"
            ajuda="Ajuda a encontrar o seu pagamento."
            maxLength={80}
            {...ligar("nome")}
          />
          <Campo
            rotulo="E-mail"
            type="email"
            placeholder="seuemail@example.com"
            ajuda="O recibo vai para este e-mail."
            {...ligar("email")}
          />
          <Campo
            rotulo="WhatsApp"
            inputMode="tel"
            placeholder="(00) 00000-0000"
            ajuda="Para suporte e aviso de renovação."
            {...ligar("whatsapp")}
          />
        </section>
      </div>

      <div className="flex flex-col gap-6 lg:sticky lg:top-6">
        <Cupom
          cupom={cupom}
          aoMudar={trocarCupom}
          erro={ehDoCupom(compra.erro) ? compra.erro : null}
          desconto={compra.carregando ? undefined : compra.dados?.desconto_pct}
          parceiro={doLink && cupom === doLink.cupom ? doLink.parceiro : undefined}
        />
        <Conta compra={compra.dados} erro={recusaDaCompra} />
        {!campoErrado && (
          <Recusado erro={erro}>
            {erro?.codigo === "pedido_em_conferencia" && (
              <LinkTexto href="/assinar/pix">Ver o pedido nº {erro.numero}</LinkTexto>
            )}
          </Recusado>
        )}
        {recusaDaCompra?.codigo === "ja_vitalicio" ? (
          <BotaoLink grande variante="principal" href="/tv">
            Voltar para a TV
          </BotaoLink>
        ) : (
          <Botao
            type="submit"
            variante="principal"
            grande
            disabled={fazendo || !compra.dados || compra.erro !== null}
          >
            <CircleDollarSign aria-hidden="true" className="size-5" />
            {fazendo
              ? "Gerando o Pix"
              : `Pagar ${compra.dados ? reais(compra.dados.total_centavos) : ""} com Pix`}
          </Botao>
        )}
        <p className="text-center text-mini text-discreto">
          Pagamento único, sem renovação automática. Nesta demonstração, nada é cobrado.
        </p>
      </div>
    </form>
  );
}

function Cupom({
  cupom,
  aoMudar,
  erro,
  desconto,
  parceiro,
}: {
  cupom: string | null;
  aoMudar: (cupom: string | null) => void;
  erro: Recusa | null;
  desconto?: number;
  parceiro?: string;
}) {
  const [digitado, setDigitado] = useState("");
  if (cupom) {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="font-semibold text-forte">Cupom de desconto</p>
        <div className="flex gap-2.5">
          <p
            className={`flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-cartao border px-4 font-mono font-semibold text-forte ${erro ? "border-erro" : "border-certo"}`}
          >
            {!erro && <Check aria-hidden="true" className="size-4.5 shrink-0 text-certo" />}
            <span className="truncate">{cupom}</span>
          </p>
          <Botao className="min-h-12" onClick={() => aoMudar(null)}>
            Remover
          </Botao>
        </div>
        <p
          role={erro ? "alert" : "status"}
          className={erro ? "text-mini text-erro" : "text-mini text-texto"}
        >
          {erro?.message ??
            (desconto === undefined
              ? "Conferindo o cupom"
              : `${parceiro ? `Cupom da indicação de ${parceiro}, aplicado pelo link` : "Cupom aplicado"}: ${desconto}% de desconto.`)}
        </p>
      </div>
    );
  }
  const aplicar = () => digitado.trim() && aoMudar(digitado.trim().toUpperCase());
  return (
    <div className="flex items-end gap-2.5">
      <div className="min-w-0 flex-1">
        <Campo
          rotulo="Cupom de desconto (opcional)"
          placeholder="Digite o cupom"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          value={digitado}
          onChange={(e) => setDigitado(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            aplicar();
          }}
        />
      </div>
      <Botao className="min-h-13" onClick={aplicar}>
        Aplicar
      </Botao>
    </div>
  );
}

function Conta({ compra, erro }: { compra?: Compra; erro: Recusa | null }) {
  if (erro) return <Recusado erro={erro} />;
  if (!compra) return <Esqueleto className="h-40 w-full" />;
  return (
    <Cartao aria-label="Resumo do pedido" className="flex flex-col gap-3 text-corpo">
      <dl className="flex flex-col gap-3">
        <div className="flex justify-between gap-4">
          <dt>
            Plano {compra.nome}
            {compra.renovacao && " (renovação)"}
          </dt>
          <dd>{reais(compra.preco_centavos)}</dd>
        </div>
        {compra.cupom && (
          <div className="flex justify-between gap-4">
            <dt>
              Cupom {compra.cupom} ({compra.desconto_pct}%)
            </dt>
            <dd className="text-certo">−{reais(compra.desconto_centavos)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-4 border-t border-borda-suave pt-3 font-semibold text-forte">
          <dt>Total</dt>
          <dd className="text-secao font-bold">{reais(compra.total_centavos)}</dd>
        </div>
      </dl>
      <p className="text-mini text-apoio">
        {compra.valido_ate
          ? `Ativo até ${data(compra.valido_ate)} depois que o pagamento for confirmado.`
          : "Sem data de fim depois que o pagamento for confirmado."}
      </p>
    </Cartao>
  );
}
