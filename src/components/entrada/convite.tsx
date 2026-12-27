"use client";

import { LinkIcon, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { EsperaDoFormulario } from "@/components/cliente/com-tv";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { MolduraDaEntrada } from "@/components/entrada/moldura";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Nota } from "@/components/ui/nota";
import { aceitar_convite, type Convite, ver_convite } from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { digitarCelular } from "@/lib/formatos";

/** Página do link que o dono envia: mostra o cupom e cria a senha. O link só funciona uma vez. */
export function PaginaDoConvite({ codigo }: { codigo: string }) {
  const [aceito, setAceito] = useState(false);
  // Depois de usado, o convite não abre de novo: a página para de perguntar por ele.
  const consulta = useDados(aceito ? null : `convite:${codigo}`, () => ver_convite(codigo));
  if (aceito) {
    return (
      <MolduraDaEntrada legenda="Parceiros">
        <EsperaDoFormulario />
      </MolduraDaEntrada>
    );
  }
  return (
    <MolduraDaEntrada legenda="Parceiros">
      {consulta.erro?.codigo.startsWith("convite_") ? (
        <>
          <h1 className="sr-only">Convite de parceiro</h1>
          <EstadoVazio
            icone={LinkIcon}
            titulo="Este link não abre mais"
            acao={
              <BotaoLink href="/entrar" className="mt-2">
                Entrar no painel
              </BotaoLink>
            }
          >
            {consulta.erro.message}
          </EstadoVazio>
        </>
      ) : (
        <Carregado consulta={consulta} espera={<EsperaDoFormulario />}>
          {(convite) => (
            <CriarSenha codigo={codigo} convite={convite} aoAceitar={() => setAceito(true)} />
          )}
        </Carregado>
      )}
    </MolduraDaEntrada>
  );
}

function CriarSenha({
  codigo,
  convite,
  aoAceitar,
}: {
  codigo: string;
  convite: Convite;
  aoAceitar: () => void;
}) {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [repetida, setRepetida] = useState("");
  const [conferir, setConferir] = useState(false);
  const curta = senha.length < 8;
  const diferente = senha !== repetida;
  const [{ fazendo, erro }, criar] = useAcao(async () => {
    setConferir(true);
    if (curta || diferente) return;
    await aceitar_convite(codigo, senha);
    aoAceitar();
    router.push("/parceiro");
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(evento: FormEvent) => {
        evento.preventDefault();
        criar();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="text-titulo font-bold tracking-tight">Olá, {convite.nome.split(" ")[0]}!</h1>
        <p className="text-pretty text-apoio">
          Você ganhou um cupom do SofáIPTV. Crie sua senha para acompanhar as vendas e pedir o saque
          do bônus.
        </p>
      </div>
      <Cartao aria-label="Seu cupom">
        <p className="text-corpo text-apoio">Seu cupom</p>
        <p className="font-mono text-titulo font-bold break-all text-forte">{convite.cupom}</p>
        <p className="text-corpo">
          {convite.desconto_pct}% de desconto para quem usa · {convite.bonus_pct}% de bônus para
          você
        </p>
      </Cartao>
      <Campo
        rotulo="Seu celular"
        ajuda="É com ele que você entra no painel."
        value={digitarCelular(convite.whatsapp)}
        readOnly
      />
      <Nota>Não use uma senha sua de verdade. Invente uma só para esta demonstração.</Nota>
      <Campo
        rotulo="Crie uma senha"
        type="password"
        autoComplete="off"
        placeholder="Mínimo de 8 caracteres"
        maxLength={72}
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        erro={conferir && curta ? "A senha precisa ter pelo menos 8 caracteres." : undefined}
      />
      <Campo
        rotulo="Repita a senha"
        type="password"
        autoComplete="off"
        placeholder="Digite de novo"
        maxLength={72}
        value={repetida}
        onChange={(e) => setRepetida(e.target.value)}
        erro={conferir && !curta && diferente ? "As duas senhas não são iguais." : undefined}
      />
      <Recusado erro={erro} />
      <Botao type="submit" variante="principal" grande disabled={fazendo}>
        {fazendo ? "Criando o acesso" : "Criar senha e entrar"}
      </Botao>
      <Nota icone={ScanLine}>Depois, cadastre sua chave Pix no painel para receber o bônus.</Nota>
    </form>
  );
}
