"use client";

import { Check, Search } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Abas, Alternador } from "@/components/ui/abas";
import { Aviso } from "@/components/ui/aviso";
import { Botao } from "@/components/ui/botao";
import { AreaTexto, Campo, Selecao } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Chip } from "@/components/ui/chip";
import { Dialogo } from "@/components/ui/dialogo";
import { Esqueleto } from "@/components/ui/esqueleto";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { LinhaLista } from "@/components/ui/linha-lista";
import { Marca } from "@/components/ui/marca";
import { Selo } from "@/components/ui/selo";
import { Tabela } from "@/components/ui/tabela";

const PLANOS = [
  { nome: "Mensal", prazo: "30 dias", preco: "R$ 9,90" },
  { nome: "Anual", prazo: "365 dias", preco: "R$ 69,90" },
  { nome: "Vitalício", prazo: "Sem data de fim", preco: "R$ 99,90" },
];

function Peca({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <Cartao aria-label={nome} className="flex break-inside-avoid flex-col gap-4">
      <h2 className="font-semibold">{nome}</h2>
      {children}
    </Cartao>
  );
}

/** Todos os componentes de ui/ lado a lado, para conferir o visual e o comportamento. */
export function Mostruario() {
  const [janela, setJanela] = useState<"centro" | "lado" | null>(null);
  const [periodo, setPeriodo] = useState<"7" | "30">("30");

  return (
    <div className="mt-8 gap-5 space-y-5 lg:columns-2">
      <Peca nome="Marca">
        <Marca />
      </Peca>
      <Peca nome="Botão">
        <div className="flex flex-wrap gap-3">
          <Botao variante="principal">
            <Check aria-hidden="true" className="size-4.5" />
            Confirmar pagamento
          </Botao>
          <Botao>Agora não</Botao>
          <Botao variante="discreto">Cancelar</Botao>
          <Botao disabled>Indisponível</Botao>
        </div>
      </Peca>
      <Peca nome="Campo, seleção e texto longo">
        <Campo rotulo="Usuário" defaultValue="usuario1" ajuda="O mesmo que veio com a lista." />
        <Campo rotulo="Senha" type="password" erro="A senha não confere. Tente de novo." />
        <Selecao rotulo="Plano" opcoes={PLANOS.map((plano) => plano.nome)} />
        <AreaTexto rotulo="Observação" placeholder="Opcional" />
      </Peca>
      <Peca nome="Selo">
        <div className="flex flex-wrap gap-2">
          <Selo tom="certo">Ativo</Selo>
          <Selo tom="info">Em teste</Selo>
          <Selo tom="atencao">Vence em 3 dias</Selo>
          <Selo tom="erro">Vencido</Selo>
          <Selo>Pausado</Selo>
        </div>
      </Peca>
      <Peca nome="Aviso">
        <Aviso tom="certo" titulo="Lista conectada" />
        <Aviso tom="atencao" titulo="Faltam 2 dias">
          O seu teste grátis está acabando.
        </Aviso>
        <Aviso tom="info" titulo="Saiu versão nova">
          A TV atualiza sozinha em até um dia.
        </Aviso>
      </Peca>
      <Peca nome="Abas e alternador">
        <Abas
          rotulo="Pedidos"
          abas={[
            { id: "confirmar", titulo: "Para confirmar", conteudo: "3 pedidos esperando." },
            { id: "confirmados", titulo: "Confirmados", conteudo: "58 pedidos em 30 dias." },
          ]}
        />
        <Alternador
          rotulo="Período"
          opcoes={[
            { valor: "7", titulo: "7 dias" },
            { valor: "30", titulo: "30 dias" },
          ]}
          valor={periodo}
          aoMudar={setPeriodo}
        />
      </Peca>
      <Peca nome="Chip">
        <div className="flex flex-wrap gap-2">
          <Chip href="#chip" ativo contagem={12}>
            Todos
          </Chip>
          <Chip href="#chip" contagem={4}>
            Ativos
          </Chip>
        </div>
      </Peca>
      <Peca nome="Tabela">
        <Tabela
          legenda="Planos e preços"
          linhas={PLANOS}
          chave={(plano) => plano.nome}
          colunas={[
            { id: "nome", titulo: "Plano", celula: (plano) => plano.nome },
            { id: "prazo", titulo: "Acesso", celula: (plano) => plano.prazo },
            { id: "preco", titulo: "Preço", celula: (plano) => plano.preco, direita: true },
          ]}
        />
      </Peca>
      <Peca nome="Linha de lista">
        <div className="-mx-3">
          <LinhaLista
            href="/telas/painel-pedidos"
            titulo="Pedidos"
            detalhe="Pix esperando confirmação"
            lado={<Selo tom="atencao">3</Selo>}
          />
          <LinhaLista href="/telas/painel-parceiros" titulo="Parceiros" detalhe="Cupons e saques" />
        </div>
      </Peca>
      <Peca nome="Estado vazio">
        <EstadoVazio icone={Search} titulo="Nada encontrado">
          Confira a escrita ou tente só uma parte do nome.
        </EstadoVazio>
      </Peca>
      <Peca nome="Esqueleto">
        <div className="flex flex-col gap-2">
          <Esqueleto className="h-5 w-2/3" />
          <Esqueleto className="h-5 w-1/2" />
        </div>
      </Peca>
      <Peca nome="Janela e painel lateral">
        <div className="flex flex-wrap gap-3">
          <Botao onClick={() => setJanela("centro")}>Abrir janela</Botao>
          <Botao onClick={() => setJanela("lado")}>Abrir painel lateral</Botao>
        </div>
        <Dialogo
          aberto={janela !== null}
          forma={janela ?? "centro"}
          titulo="Confirmar este pagamento?"
          aoFechar={() => setJanela(null)}
          acoes={
            <>
              <Botao onClick={() => setJanela(null)}>Agora não</Botao>
              <Botao variante="principal" onClick={() => setJanela(null)}>
                Confirmar
              </Botao>
            </>
          }
        >
          Ao confirmar, a TV é liberada na hora.
        </Dialogo>
      </Peca>
    </div>
  );
}
