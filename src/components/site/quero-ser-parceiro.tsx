"use client";

import { type FormEvent, useState } from "react";
import { Recusado } from "@/components/demonstracao/carregado";
import { Exemplo } from "@/components/demonstracao/exemplo";
import { Resultado } from "@/components/demonstracao/resultado";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Ficha } from "@/components/ui/ficha";
import { Opcao } from "@/components/ui/opcao";
import { Passos } from "@/components/ui/passos";
import { type Divulga, quero_ser_parceiro } from "@/lib/dados";
import { useAcao } from "@/lib/dados/use-dados";
import { comoDivulga, DIVULGA } from "@/lib/divulga";
import { digitarCelular } from "@/lib/formatos";

const EXEMPLO = { nome: "Pessoa de Exemplo", whatsapp: "(00) 90000-0110" };

export function QueroSerParceiro() {
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [divulga, setDivulga] = useState<Divulga>("vendo_listas");
  const [enviado, setEnviado] = useState(false);
  const [{ fazendo, erro }, enviar] = useAcao(async () => {
    await quero_ser_parceiro(nome, whatsapp, divulga);
    setEnviado(true);
    scrollTo({ top: 0 });
  });

  if (enviado) {
    return (
      <Resultado
        tipo="recebido"
        titulo="Recebemos o seu contato"
        texto="A gente vai chamar você no WhatsApp para conversar. Fique de olho nas mensagens."
      >
        <Ficha
          dados={[
            { rotulo: "Nome", valor: nome.trim() },
            { rotulo: "WhatsApp", valor: whatsapp },
            { rotulo: "Como divulga", valor: comoDivulga(divulga) },
          ]}
        />
        <BotaoLink grande href="/site">
          Voltar para o site
        </BotaoLink>
      </Resultado>
    );
  }

  const doCampo = (codigo: string) => (erro?.codigo === codigo ? erro.message : undefined);
  const temCampo = erro && ["nome_invalido", "whatsapp_invalido"].includes(erro.codigo);

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="flex flex-col gap-2.5">
        <p className="text-corpo font-semibold text-principal">Parceiros</p>
        <h1 className="text-chamada font-bold tracking-tight">Quero ser parceiro</h1>
        <p className="text-pretty text-apoio">
          Deixe o seu contato. A gente chama você no WhatsApp para combinar o cupom e a comissão.
        </p>
        <ComoFunciona className="mt-6 max-lg:hidden" />
      </div>
      <Cartao aria-label="Seus dados">
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(evento: FormEvent) => {
            evento.preventDefault();
            enviar();
          }}
        >
          <Exemplo
            aoPreencher={() => {
              setNome(EXEMPLO.nome);
              setWhatsapp(EXEMPLO.whatsapp);
            }}
          />
          <Campo
            rotulo="Nome completo"
            placeholder="Como você se chama"
            autoComplete="off"
            maxLength={80}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            erro={doCampo("nome_invalido")}
          />
          <Campo
            rotulo="WhatsApp, com DDD"
            placeholder="(00) 0 0000-0000"
            inputMode="tel"
            autoComplete="off"
            value={whatsapp}
            onChange={(e) => setWhatsapp(digitarCelular(e.target.value))}
            erro={doCampo("whatsapp_invalido")}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-corpo text-apoio">Como você pretende divulgar?</legend>
            {DIVULGA.map((opcao) => (
              <Opcao
                key={opcao.valor}
                name="divulga"
                titulo={opcao.titulo}
                checked={divulga === opcao.valor}
                onChange={() => setDivulga(opcao.valor)}
              />
            ))}
          </fieldset>
          {!temCampo && <Recusado erro={erro} />}
          <Botao type="submit" variante="principal" grande disabled={fazendo}>
            {fazendo ? "Enviando" : "Enviar meus dados"}
          </Botao>
          <p className="text-center text-mini text-discreto">
            Usamos os seus dados só para falar com você sobre a parceria.
          </p>
        </form>
      </Cartao>
      <ComoFunciona className="lg:hidden" />
    </div>
  );
}

const ComoFunciona = ({ className }: { className: string }) => (
  <Passos
    className={className}
    passos={[
      {
        id: "preenche",
        titulo: "Você preenche",
        texto: "Só nome, WhatsApp e como você divulga.",
      },
      {
        id: "conversa",
        titulo: "A gente conversa",
        texto: "Chamamos você no WhatsApp para entender o seu trabalho.",
      },
      {
        id: "indica",
        titulo: "Você começa a indicar",
        texto: "Recebe o seu link, o seu cupom e o acesso ao painel de comissões.",
      },
    ]}
  />
);
