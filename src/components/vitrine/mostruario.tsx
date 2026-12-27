"use client";

import { Check, KeyRound, Search } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Abas, Alternador } from "@/components/ui/abas";
import { Avatar } from "@/components/ui/avatar";
import { Aviso } from "@/components/ui/aviso";
import { Barra } from "@/components/ui/barra";
import { Botao } from "@/components/ui/botao";
import { BotaoCopiar } from "@/components/ui/botao-copiar";
import { AreaTexto, Campo, CampoBusca, Selecao } from "@/components/ui/campo";
import { Cartao } from "@/components/ui/cartao";
import { Chip } from "@/components/ui/chip";
import { Contador } from "@/components/ui/contador";
import { Dialogo } from "@/components/ui/dialogo";
import { Esqueleto } from "@/components/ui/esqueleto";
import { EstadoVazio } from "@/components/ui/estado-vazio";
import { Ficha } from "@/components/ui/ficha";
import { Filtro } from "@/components/ui/filtro";
import { GraficoDias } from "@/components/ui/grafico-dias";
import { Indicador } from "@/components/ui/indicador";
import { Interruptor } from "@/components/ui/interruptor";
import { LinhaLista } from "@/components/ui/linha-lista";
import { LinkParaCopiar } from "@/components/ui/link-para-copiar";
import { LinkTexto } from "@/components/ui/link-texto";
import { Marca } from "@/components/ui/marca";
import { Nota } from "@/components/ui/nota";
import { Opcao } from "@/components/ui/opcao";
import { Paginacao } from "@/components/ui/paginacao";
import { Andamento, Passos } from "@/components/ui/passos";
import { QrDeMentira } from "@/components/ui/qr-de-mentira";
import { Selo } from "@/components/ui/selo";
import { Sinal } from "@/components/ui/sinal";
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
  const [ligado, setLigado] = useState(true);
  const [plano, setPlano] = useState("Anual");
  const [filtro, setFiltro] = useState<"ativos" | "vencidos">("ativos");
  const [pagina, setPagina] = useState(0);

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
          <Botao variante="realce">Lembrar</Botao>
          <Botao disabled>Indisponível</Botao>
          <BotaoCopiar texto="ABC123">Copiar cupom</BotaoCopiar>
        </div>
      </Peca>
      <Peca nome="Campo, seleção e texto longo">
        <Campo rotulo="Usuário" defaultValue="usuario1" ajuda="O mesmo que veio com a lista." />
        <Campo rotulo="Senha" type="password" erro="A senha não confere. Tente de novo." />
        <Selecao rotulo="Plano" opcoes={PLANOS.map((plano) => plano.nome)} />
        <Campo rotulo="Preço" antes="R$" defaultValue="69,90" inputMode="decimal" />
        <CampoBusca rotulo="Buscar aparelho" placeholder="Código da TV ou WhatsApp" />
        <AreaTexto rotulo="Observação" placeholder="Opcional" />
      </Peca>
      <Peca nome="Opção e interruptor">
        <fieldset className="flex flex-col gap-4">
          <legend className="sr-only">Plano de exemplo</legend>
          {PLANOS.map(({ nome, prazo, preco }) => (
            <Opcao
              key={nome}
              name="plano-exemplo"
              titulo={nome}
              detalhe={prazo}
              lado={preco}
              selo={nome === "Anual" ? "Mais vantajoso" : undefined}
              checked={plano === nome}
              onChange={() => setPlano(nome)}
            />
          ))}
        </fieldset>
        <Interruptor
          rotulo="Cupom ativo"
          detalhe="Desligue para pausar o cupom."
          ligado={ligado}
          aoMudar={setLigado}
        />
      </Peca>
      <Peca nome="Nota">
        <Nota icone={KeyRound}>O link de acesso funciona uma vez só.</Nota>
        <Nota destaque>Este Pix é de mentira.</Nota>
      </Peca>
      <Peca nome="Ficha, avatar e contador">
        <p className="flex items-center gap-3 font-semibold text-forte">
          <Avatar nome="Carlos Mota" />
          Carlos Mota <Contador valor={3} texto="pedidos para confirmar" />
        </p>
        <Ficha
          dados={[
            { rotulo: "Plano", valor: "Anual" },
            { rotulo: "Valor pago", valor: "R$ 62,91" },
          ]}
        />
      </Peca>
      <Peca nome="Passos, andamento e sinal">
        <Passos
          passos={[
            { id: "lista", titulo: "Cadastre a lista", texto: "Pelo celular." },
            { id: "assista", titulo: "Assista", texto: "Na TV." },
          ]}
        />
        <Andamento
          etapas={[
            { titulo: "Pix gerado", detalhe: "Pedido nº 1044", situacao: "feita" },
            { titulo: "Confirmação", detalhe: "Conferindo o Pix", situacao: "agora" },
            { titulo: "TV liberada", detalhe: "Falta pouco", situacao: "depois" },
          ]}
        />
        <Sinal tipo="feito" />
      </Peca>
      <Peca nome="Gráfico de dias e barra">
        <GraficoDias
          dias={[2, 3, 1, 4, 2, 0, 3].map((vendas, i) => ({ dia: `2026-11-1${i}`, vendas }))}
        />
        <Barra porcento={65} />
        <Indicador rotulo="Faturamento" valor="R$ 3.298,56">
          58 pagamentos confirmados
        </Indicador>
      </Peca>
      <Peca nome="Filtro e paginação">
        <Filtro
          rotulo="Situação de exemplo"
          opcoes={[
            { valor: "ativos", titulo: "Ativos", contagem: 412 },
            { valor: "vencidos", titulo: "Vencidos", contagem: 63 },
          ]}
          valor={filtro}
          aoMudar={setFiltro}
        />
        <Paginacao
          pagina={pagina}
          porPagina={10}
          total={63}
          texto="aparelhos"
          aoMudar={setPagina}
        />
      </Peca>
      <Peca nome="Links">
        <LinkParaCopiar
          rotulo="Link de divulgação"
          escrito="sofaiptv.com.br/c/ABC123"
          completo="https://sofaiptv.com.br/c/ABC123"
        />
        <LinkTexto href="/#telas">Ver as telas</LinkTexto>
      </Peca>
      <Peca nome="QR Code de demonstração">
        <div className="w-40">
          <QrDeMentira semente="mostruario" />
        </div>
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
          estreita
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
