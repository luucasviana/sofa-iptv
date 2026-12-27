"use client";

import { MonitorUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { EsperaDoFormulario } from "@/components/cliente/com-tv";
import { FormCodigo } from "@/components/cliente/form-codigo";
import { Titulo } from "@/components/cliente/moldura";
import { CartaoDaTv } from "@/components/cliente/tv";
import { Carregado, Recusado } from "@/components/demonstracao/carregado";
import { Resultado } from "@/components/demonstracao/resultado";
import { Alternador } from "@/components/ui/abas";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import { Esqueleto } from "@/components/ui/esqueleto";
import { Ficha } from "@/components/ui/ficha";
import { LinkTexto } from "@/components/ui/link-texto";
import { Nota } from "@/components/ui/nota";
import { ler_lista, salvar_lista, type TipoDeLista, type Tv } from "@/lib/dados";
import { useAcao, useDados } from "@/lib/dados/use-dados";
import { useMemoria, useNoNavegador } from "@/lib/demonstracao/use-memoria";

export function PedirCodigo() {
  const router = useRouter();
  const { tv } = useMemoria();
  if (!useNoNavegador()) return <EsperaDoFormulario />;
  return <FormCodigo inicial={tv} aoAchar={() => router.push("/lista/dados")} />;
}

const EXEMPLO = {
  servidor: "http://servidor.example.com:8080",
  usuario: "usuario1",
  senha: "exemplo123",
  link: "http://servidor.example.com:8080/lista.m3u",
};

const ehEndereco = (texto: string) => /^https?:\/\/[^\s/]+\.[^\s/]+/i.test(texto.trim());

export function DadosDaLista({ tv }: { tv: Tv }) {
  const router = useRouter();
  const [tipo, setTipo] = useState<TipoDeLista>("senha");
  const [campos, setCampos] = useState(EXEMPLO);
  const [falta, setFalta] = useState<Partial<typeof EXEMPLO>>({});
  const [{ fazendo, erro }, enviar] = useAcao(async () => {
    const limpos = {
      servidor: campos.servidor.trim(),
      usuario: campos.usuario.trim(),
      senha: campos.senha,
    };
    await salvar_lista(
      tv,
      tipo === "link" ? { tipo, link: campos.link.trim() } : { tipo, ...limpos },
    );
    router.push("/lista/enviada");
  });

  const ligar = (campo: keyof typeof EXEMPLO) => ({
    value: campos[campo],
    erro: falta[campo],
    autoComplete: "off",
    spellCheck: false,
    maxLength: 500,
    onChange: (e: { target: { value: string } }) =>
      setCampos((atuais) => ({ ...atuais, [campo]: e.target.value })),
  });

  function conferir(evento: FormEvent) {
    evento.preventDefault();
    const novo: typeof falta =
      tipo === "link"
        ? { link: ehEndereco(campos.link) ? undefined : "O link começa com http:// ou https://." }
        : {
            servidor: ehEndereco(campos.servidor)
              ? undefined
              : "O endereço começa com http:// ou https://.",
            usuario: campos.usuario.trim() ? undefined : "Digite o usuário que veio com a lista.",
            senha: campos.senha ? undefined : "Digite a senha que veio com a lista.",
          };
    setFalta(novo);
    if (Object.values(novo).every((texto) => !texto)) enviar();
  }

  return (
    <form noValidate onSubmit={conferir} className="flex flex-col gap-5">
      <Titulo texto="Digite os dados da sua lista. A TV recebe e carrega tudo sozinha.">
        Cadastrar lista
      </Titulo>
      <CartaoDaTv rotulo="Sua TV" tv={tv} encontrada>
        <p className="flex flex-wrap items-center gap-x-1.5 text-corpo text-apoio">
          Não é a sua TV? <LinkTexto href="/lista">Digitar outro código</LinkTexto>
        </p>
      </CartaoDaTv>
      <Nota destaque>
        <strong className="font-semibold text-forte">Não digite uma lista de verdade.</strong> Os
        campos já vêm com um exemplo. O que for enviado fica cifrado neste navegador.
      </Nota>
      <Alternador
        rotulo="Tipo de lista"
        valor={tipo}
        aoMudar={setTipo}
        larga
        opcoes={[
          { valor: "senha", titulo: "Usuário e senha" },
          { valor: "link", titulo: "Link M3U" },
        ]}
      />
      {tipo === "senha" ? (
        <>
          <Campo rotulo="Endereço do servidor" inputMode="url" {...ligar("servidor")} />
          <Campo rotulo="Usuário" autoCapitalize="none" {...ligar("usuario")} />
          <Campo rotulo="Senha" type="password" {...ligar("senha")} autoComplete="new-password" />
        </>
      ) : (
        <Campo rotulo="Link da lista" inputMode="url" {...ligar("link")} />
      )}
      <Recusado erro={erro} />
      <Botao type="submit" variante="principal" grande disabled={fazendo}>
        <MonitorUp aria-hidden="true" className="size-5" />
        {fazendo ? "Enviando" : "Enviar para a TV"}
      </Botao>
      <p className="text-center text-mini text-discreto">
        Não precisa criar conta: a lista fica guardada com o código e a chave da sua TV.
      </p>
    </form>
  );
}

const semCaminho = (endereco: string) => {
  try {
    return new URL(endereco).hostname;
  } catch {
    return endereco;
  }
};

export function ListaEnviada({ tv }: { tv: Tv }) {
  const lista = useDados(`lista:${tv.codigo}`, () => ler_lista(tv));
  return (
    <Resultado
      tipo="feito"
      titulo="Lista enviada para a TV"
      texto="Olhe para a TV: ela já está carregando os canais, os filmes e as séries."
    >
      <Carregado consulta={lista} espera={<Esqueleto className="h-36 w-full" />}>
        {(dados) => (
          <Ficha
            dados={[
              ...(dados.tipo === "senha"
                ? [
                    { rotulo: "Tipo", valor: "Usuário e senha" },
                    { rotulo: "Servidor", valor: semCaminho(dados.servidor) },
                    { rotulo: "Usuário", valor: dados.usuario },
                  ]
                : [
                    { rotulo: "Tipo", valor: "Link M3U" },
                    { rotulo: "Servidor", valor: semCaminho(dados.link) },
                  ]),
              { rotulo: "TV", valor: tv.codigo },
            ]}
          />
        )}
      </Carregado>
      <BotaoLink grande variante="principal" href="/tv">
        Olhar para a TV
      </BotaoLink>
      <BotaoLink grande href="/lista/dados">
        Corrigir os dados
      </BotaoLink>
      <p className="text-center text-mini text-discreto">
        Se estiver tudo certo, pode fechar esta página.
      </p>
    </Resultado>
  );
}
