"use client";

import { Check } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { Cabecalho } from "@/components/painel/cabecalho";
import { EsperaDoPainel } from "@/components/painel/moldura";
import { Aviso } from "@/components/ui/aviso";
import { Botao } from "@/components/ui/botao";
import { Campo, Selecao } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Interruptor } from "@/components/ui/interruptor";
import { Nota } from "@/components/ui/nota";
import { Selo } from "@/components/ui/selo";
import {
  ajustes,
  type Ajustes as DoBanco,
  type Plano,
  type PlanoDoPainel,
  planos,
  Recusa,
  salvar_ajustes,
} from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { centavos, digitarCelular, paraDigitar } from "@/lib/formatos";
import { DURACAO } from "@/lib/planos";

export function Ajustes() {
  const consulta = useDados("ajustes", async () => {
    const [doBanco, dosPlanos] = await Promise.all([ajustes(), planos()]);
    return { doBanco, dosPlanos };
  });
  return (
    <Carregado consulta={consulta} espera={<EsperaDoPainel />}>
      {(dados) => <Formulario {...dados} />}
    </Carregado>
  );
}

const Bloco = ({
  titulo,
  texto,
  children,
}: {
  titulo: string;
  texto?: string;
  children: ReactNode;
}) => (
  <Cartao aria-label={titulo} className="mb-4 flex break-inside-avoid flex-col gap-4 sm:p-6">
    <div>
      <h2 className="text-destaque font-semibold">{titulo}</h2>
      {texto && <p className="text-mini text-apoio">{texto}</p>}
    </div>
    {children}
  </Cartao>
);

const NUMEROS = {
  teste_dias: "Dias de teste",
  aviso_dias: "Avisar antes do fim",
  desconto_padrao: "Desconto padrão",
  bonus_padrao: "Bônus padrão",
} as const;

type Numero = keyof typeof NUMEROS;
type Texto = "whatsapp_suporte" | "email_recibos" | "pagina_assinatura" | "pix_chave" | "pix_nome";

function lerNumero(texto: string, nome: string) {
  if (!texto) throw new Recusa("", `Preencha o campo ${nome}.`);
  return Number(texto);
}

function Formulario({ doBanco, dosPlanos }: { doBanco: DoBanco; dosPlanos: PlanoDoPainel[] }) {
  const [novos, setNovos] = useState(doBanco);
  const [numeros, setNumeros] = useState<Record<Numero, string>>({
    teste_dias: `${doBanco.teste_dias}`,
    aviso_dias: `${doBanco.aviso_dias}`,
    desconto_padrao: `${doBanco.desconto_padrao}`,
    bonus_padrao: `${doBanco.bonus_padrao}`,
  });
  const [precos, setPrecos] = useState(
    dosPlanos.map((p) => ({ ...p, preco: paraDigitar(p.preco_centavos) })),
  );
  const [salvo, setSalvo] = useState(false);

  const [{ fazendo, erro }, salvar] = useAcao(async () => {
    setSalvo(false);
    const planosNovos = precos.map(({ codigo, nome, preco, a_venda }) => {
      const preco_centavos = centavos(preco);
      if (preco_centavos === null) {
        throw new Recusa("", `Digite o preço do plano ${nome} assim: 9,90.`);
      }
      return { codigo, preco_centavos, a_venda };
    });
    if (!planosNovos.some((p) => p.codigo === novos.plano_destaque && p.a_venda)) {
      throw new Recusa("", "O plano em destaque precisa estar à venda.");
    }
    await salvar_ajustes(
      {
        ...novos,
        teste_dias: lerNumero(numeros.teste_dias, NUMEROS.teste_dias),
        aviso_dias: lerNumero(numeros.aviso_dias, NUMEROS.aviso_dias),
        desconto_padrao: lerNumero(numeros.desconto_padrao, NUMEROS.desconto_padrao),
        bonus_padrao: lerNumero(numeros.bonus_padrao, NUMEROS.bonus_padrao),
        whatsapp_suporte: novos.whatsapp_suporte?.replace(/\D/g, "") || null,
        email_recibos: novos.email_recibos?.trim() || null,
        pix_chave: novos.pix_chave?.trim() || null,
      },
      planosNovos,
    );
    setSalvo(true);
  });

  function mudar(parte: Partial<DoBanco>) {
    setSalvo(false);
    setNovos((antes) => ({ ...antes, ...parte }));
  }
  function mudarPreco(codigo: Plano, parte: { preco?: string; a_venda?: boolean }) {
    setSalvo(false);
    setPrecos((antes) => antes.map((p) => (p.codigo === codigo ? { ...p, ...parte } : p)));
  }
  const numero = (campo: Numero) => ({
    rotulo: NUMEROS[campo],
    inputMode: "numeric" as const,
    value: numeros[campo],
    onChange: (e: { target: { value: string } }) => {
      setSalvo(false);
      const valor = e.target.value.replace(/\D/g, "").slice(0, 2);
      setNumeros((antes) => ({ ...antes, [campo]: valor }));
    },
  });
  const texto = (campo: Texto) => ({
    autoComplete: "off",
    value: novos[campo] ?? "",
    onChange: (e: { target: { value: string } }) => mudar({ [campo]: e.target.value }),
  });
  const botao = (className: string) => (
    <Botao type="submit" variante="principal" disabled={fazendo} className={className}>
      <Check aria-hidden="true" className="size-4.5" />
      {fazendo ? "Salvando" : "Salvar alterações"}
    </Botao>
  );

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(evento: FormEvent) => {
        evento.preventDefault();
        salvar();
      }}
    >
      <Cabecalho titulo="Ajustes" texto="Mudanças aqui valem para os próximos pedidos.">
        {botao("max-lg:hidden")}
      </Cabecalho>
      <Nota>Não digite dados reais. O que você escrever fica só neste navegador.</Nota>
      <div className="md:columns-2 md:gap-4 xl:columns-3">
        <Bloco
          titulo="Planos e preços"
          texto="Você define os preços. O cliente vê estes valores na TV e no celular."
        >
          {precos.map(({ codigo, nome, preco, a_venda }) => (
            <div key={codigo} className="flex items-end gap-4 border-t border-borda-suave pt-4">
              <div className="min-w-0 flex-1">
                <Campo
                  rotulo={nome}
                  aria-label={`Preço do plano ${nome}`}
                  ajuda={codigo === "vitalicio" ? "Sem data de fim" : DURACAO[codigo]}
                  antes="R$"
                  inputMode="decimal"
                  autoComplete="off"
                  maxLength={9}
                  value={preco}
                  onChange={(e) => mudarPreco(codigo, { preco: e.target.value })}
                />
              </div>
              <Interruptor
                rotuloEscondido
                rotulo={`Plano ${nome} à venda`}
                className="mb-7.5"
                ligado={a_venda}
                aoMudar={(ligado) => mudarPreco(codigo, { a_venda: ligado })}
              />
            </div>
          ))}
          <Selecao
            rotulo="Plano em destaque"
            ajuda="Ganha o selo “Mais vantajoso” na TV e no celular."
            opcoes={precos.map((p) => ({ valor: p.codigo, titulo: p.nome }))}
            value={novos.plano_destaque}
            onChange={(e) => mudar({ plano_destaque: e.target.value as Plano })}
          />
        </Bloco>
        <Bloco titulo="Teste grátis">
          <Interruptor
            rotulo="Teste grátis ligado"
            detalhe="Toda TV nova começa no teste."
            ligado={novos.teste_ligado}
            aoMudar={(teste_ligado) => mudar({ teste_ligado })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Campo {...numero("teste_dias")} depois="dias" />
            <Campo {...numero("aviso_dias")} depois="dias" />
          </div>
          <Nota>O aviso aparece na TV com o QR Code para assinar.</Nota>
        </Bloco>
        <Bloco titulo="Cupons de parceiros" texto="Desconto do cliente e bônus do parceiro.">
          <div className="grid grid-cols-2 gap-4">
            <Campo {...numero("desconto_padrao")} depois="%" />
            <Campo {...numero("bonus_padrao")} depois="%" />
          </div>
          <Nota>
            Valem para novos parceiros; dá para mudar em cada um. O cupom vale na primeira compra de
            cada TV e o bônus entra quando você confirma o pagamento. O parceiro pode sacar 10 dias
            depois.
          </Nota>
        </Bloco>
        <Bloco titulo="Atendimento">
          <Campo
            rotulo="WhatsApp de suporte"
            placeholder="(00) 00000-0000"
            {...texto("whatsapp_suporte")}
            inputMode="tel"
            value={digitarCelular(novos.whatsapp_suporte ?? "")}
          />
          <Campo
            rotulo="E-mail que envia os recibos"
            type="email"
            placeholder="seuemail@example.com"
            {...texto("email_recibos")}
          />
          <Campo rotulo="Página de assinatura" {...texto("pagina_assinatura")} />
        </Bloco>
        <Bloco titulo="Recebimento por Pix">
          <Campo
            rotulo="Chave Pix que recebe os pagamentos"
            placeholder="CPF, CNPJ, e-mail ou celular"
            ajuda="Nesta demonstração ela não é usada: o Pix do cliente é de mentira."
            {...texto("pix_chave")}
          />
          <Campo rotulo="Nome que o cliente vê no Pix" maxLength={25} {...texto("pix_nome")} />
          <div className="flex flex-col items-start gap-2 border-t border-borda-suave pt-4">
            <h3 className="text-corpo font-semibold">Confirmação dos pagamentos</h3>
            <Selo tom="atencao">Manual</Selo>
            <p className="text-mini text-apoio">
              Você confere o Pix no banco e confirma em Pedidos. A TV é liberada na hora e o bônus
              entra para o parceiro.
            </p>
          </div>
          <Interruptor
            disabled
            rotulo="Confirmação automática"
            detalhe="Usa a sua API de pagamento. Desligada por enquanto."
            ligado={false}
          />
          <Selecao
            rotulo="Cancelar pedido sem pagamento depois de"
            opcoes={[...new Set([12, 24, 48, 72, novos.cancelar_apos_horas])]
              .sort((a, b) => a - b)
              .map((horas) => ({ valor: `${horas}`, titulo: `${horas} horas` }))}
            value={`${novos.cancelar_apos_horas}`}
            onChange={(e) => mudar({ cancelar_apos_horas: Number(e.target.value) })}
          />
        </Bloco>
      </div>
      <div className="flex flex-col gap-3 max-lg:sticky max-lg:bottom-18 max-lg:-mx-4 max-lg:border-t max-lg:border-borda max-lg:bg-rebaixado max-lg:p-4">
        <Recusado erro={erro} />
        {salvo && (
          <Aviso tom="certo" titulo="Ajustes salvos">
            O site e os próximos pedidos já usam os valores novos.
          </Aviso>
        )}
        {botao("min-h-13 lg:hidden")}
      </div>
    </form>
  );
}
