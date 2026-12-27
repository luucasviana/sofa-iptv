"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Recusado } from "@/components/demonstracao/carregado";
import { EntrarComo } from "@/components/demonstracao/entrar-como";
import { MolduraDaEntrada } from "@/components/entrada/moldura";
import { Botao } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Dialogo } from "@/components/ui/dialogo";
import { Nota } from "@/components/ui/nota";
import { entrar, quem_sou } from "@/lib/dados";
import { useAcao } from "@/lib/dados/use-dados";
import { digitarCelular } from "@/lib/formatos";

export function Entrar() {
  const router = useRouter();
  const [celular, setCelular] = useState("");
  const [senha, setSenha] = useState("");
  const [esqueceu, setEsqueceu] = useState(false);
  const [{ fazendo, erro }, tentar] = useAcao(async () => {
    await entrar(celular, senha);
    router.push((await quem_sou()) === "dono" ? "/painel" : "/parceiro");
  });
  return (
    <MolduraDaEntrada legenda="Painel">
      <Nota destaque>
        <p className="text-corpo">
          <strong className="font-semibold text-forte">Na demonstração, entre sem senha.</strong>{" "}
          Escolha de quem é o painel que você quer ver.
        </p>
        <div className="mt-3 mb-1 flex flex-col gap-3">
          <EntrarComo quem="dono" variante="principal">
            Entrar como dono
          </EntrarComo>
          <EntrarComo quem={{ cupom: "ABC123" }}>Entrar como parceiro</EntrarComo>
        </div>
        <p className="mt-3">
          O parceiro é Carlos, que já pediu um saque. Para fazer um pedido novo, entre como Bruna.
        </p>
        <EntrarComo quem={{ cupom: "BRUNA10" }} variante="discreto" className="-ml-4.5">
          Entrar como Bruna
        </EntrarComo>
      </Nota>
      <Cartao aria-labelledby="entrar" className="sm:p-7">
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(evento: FormEvent) => {
            evento.preventDefault();
            tentar();
          }}
        >
          <div className="flex flex-col gap-1">
            <h1 id="entrar" className="text-titulo font-bold tracking-tight">
              Entrar no painel
            </h1>
            <p className="text-corpo text-apoio">
              A mesma tela serve para o dono e para os parceiros. Aqui, só entra por senha quem
              criou uma pelo link de convite.
            </p>
          </div>
          <Campo
            rotulo="Celular (WhatsApp)"
            inputMode="tel"
            autoComplete="off"
            placeholder="(00) 90000-0000"
            value={celular}
            onChange={(e) => setCelular(digitarCelular(e.target.value))}
          />
          <Campo
            rotulo="Senha"
            type="password"
            autoComplete="off"
            placeholder="Sua senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          <Recusado erro={erro} />
          <Botao type="submit" grande disabled={fazendo || !celular || !senha}>
            {fazendo ? "Entrando" : "Entrar"}
          </Botao>
          <Botao
            variante="discreto"
            className="self-center underline underline-offset-4"
            onClick={() => setEsqueceu(true)}
          >
            Esqueci a senha
          </Botao>
        </form>
      </Cartao>
      <Nota>Parceiro novo? O acesso chega por um link que o dono envia pelo WhatsApp.</Nota>
      <Dialogo
        aberto={esqueceu}
        titulo="Esqueci a senha"
        aoFechar={() => setEsqueceu(false)}
        acoes={<Botao onClick={() => setEsqueceu(false)}>Entendi</Botao>}
      >
        <p className="text-corpo">
          Peça ao dono do app um link novo de acesso. Ele gera o link em Parceiros, e você cria
          outra senha ao abrir.
        </p>
      </Dialogo>
    </MolduraDaEntrada>
  );
}
