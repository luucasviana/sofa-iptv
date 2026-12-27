/** O que cada operação do banco recebe e devolve. Dinheiro em centavos; data em texto ISO. */

export type Plano = "mensal" | "anual" | "vitalicio";
export type Tv = { codigo: string; chave: string };

export type Ofertas = {
  planos: {
    codigo: Plano;
    nome: string;
    preco_centavos: number;
    por_mes_centavos: number | null;
    destaque: boolean;
  }[];
  teste_dias: number | null;
  whatsapp_suporte: string | null;
  pagina_assinatura: string;
};

export type SituacaoDaTv = "novo" | "em_teste" | "teste_encerrado" | "ativo" | "vencido";

export type ResumoDaTv = {
  codigo: string;
  situacao: SituacaoDaTv;
  dias_restantes: number | null;
  avisar_fim: boolean;
  teste: { inicio: string; fim: string } | null;
  assinatura: {
    situacao: "ativa" | "vencida" | "nunca";
    plano: Plano | null;
    nome: string | null;
    inicio: string | null;
    fim: string | null;
  };
  lista: { tipo: TipoDeLista; enviada_em: string; carregada_em: string | null } | null;
};

export type TipoDeLista = "senha" | "link";
export type Lista =
  | { tipo: "senha"; servidor: string; usuario: string; senha: string }
  | { tipo: "link"; link: string };

export type Cupom = { cupom: string; parceiro: string; desconto_pct: number };

export type Compra = {
  plano: Plano;
  nome: string;
  renovacao: boolean;
  preco_centavos: number;
  cupom: string | null;
  desconto_pct: number;
  desconto_centavos: number;
  total_centavos: number;
  valido_ate: string | null;
};

export type SituacaoDoPedido = "aguardando" | "confirmado" | "cancelado";

export type PedidoDoCliente = Omit<Compra, "renovacao"> & {
  numero: number;
  situacao: SituacaoDoPedido;
  codigo: string;
  criado_em: string;
  avisou_em: string | null;
  confirmado_em: string | null;
};

export type Comprador = { nome: string; email: string; whatsapp: string };

export type Divulga = "vendo_listas" | "instalo_tvs" | "redes_sociais" | "loja" | "outro";

export type Convite = {
  nome: string;
  whatsapp: string;
  cupom: string;
  desconto_pct: number;
  bonus_pct: number;
  ja_tem_acesso: boolean;
};

export type Quem = "dono" | "parceiro" | null;

export type Resumo = {
  inicio: string;
  fim: string;
  para_confirmar: { pedidos: number; total_centavos: number };
  saques_para_pagar: { pedidos: number; total_centavos: number };
  vendas: {
    pagamentos: number;
    faturamento_centavos: number;
    bonus_centavos: number;
    liquido_centavos: number;
    com_cupom: number;
    renovaram: number;
    novos: number;
  };
  variacao_pct: number | null;
  aparelhos: {
    total: number;
    ativos: number;
    em_teste: number;
    vencem_em_7_dias: number;
    vencidos: number;
    teste_encerrado: number;
  };
  conversao_pct: number | null;
  por_dia: { dia: string; vendas: number }[];
  por_plano: { plano: Plano; nome: string; vendas: number; total_centavos: number }[];
};

export type Periodo = { inicio: string; fim: string };

export type PedidoDoPainel = {
  numero: number;
  identificador_pix: string;
  criado_em: string;
  codigo: string;
  cliente_nome: string;
  cliente_email: string;
  cliente_whatsapp: string;
  plano: Plano;
  plano_nome: string;
  renovacao: boolean;
  cupom: string | null;
  parceiro: string | null;
  desconto_pct: number;
  bonus_pct: number;
  total_centavos: number;
  bonus_centavos: number | null;
  situacao: SituacaoDoPedido;
  avisou_em: string | null;
  confirmado_em: string | null;
  cancelado_em: string | null;
  valido_ate: string | null;
};

export type Pagina = { limite: number; pular: number };

export type FiltroDePedidos = Partial<Periodo> &
  Partial<Pagina> & {
    situacao?: SituacaoDoPedido;
    plano?: string;
    cupom?: string;
    busca?: string;
    antigosPrimeiro?: boolean;
  };

export type ContagemDePedidos = { confirmado: number; cancelado: number; todos: number };

export type AparelhoDoPainel = {
  codigo: string;
  situacao: SituacaoDaTv;
  dias_restantes: number | null;
  vence_em_7_dias: boolean;
  plano: Plano | null;
  plano_nome: string | null;
  valido_ate: string | null;
  cliente_nome: string | null;
  cliente_whatsapp: string | null;
  cupom: string | null;
  pedido_aberto: number | null;
  pedido_aberto_plano: Plano | null;
  pedido_aberto_renovacao: boolean | null;
  ultimo_acesso: string | null;
};

export type GrupoDeAparelhos = "todos" | SituacaoDaTv | "vence_em_7_dias";

export type FiltroDeAparelhos = Partial<Pagina> & {
  grupo?: GrupoDeAparelhos;
  plano?: string;
  cupom?: string;
  busca?: string;
};

export type Numeros = {
  usaram: number;
  pedidos: number;
  pagaram: number;
  ativos: number;
  vendas_centavos: number;
  bonus_centavos: number;
  a_receber_centavos: number;
  no_prazo_centavos: number;
  no_prazo_vendas: number;
  libera_primeiro: string | null;
  libera_ultimo: string | null;
  disponivel_centavos: number;
  disponivel_vendas: number;
  recebido_centavos: number;
};

export type TipoDePix = "email" | "cpf" | "cnpj" | "celular" | "aleatoria";

export type Parceiro = {
  id: string;
  nome: string;
  whatsapp: string;
  cupom: string;
  cupom_ativo: boolean;
  desconto_pct: number;
  bonus_pct: number;
  pix_tipo: TipoDePix | null;
  pix_chave: string | null;
};

export type ParceiroDoPainel = Parceiro & {
  tem_acesso: boolean;
  saque_aberto: string | null;
  numeros: Numeros;
};

export type NovoParceiro = {
  nome: string;
  whatsapp: string;
  cupom: string;
  desconto_pct: number;
  bonus_pct: number;
  cupom_ativo: boolean;
  interessado?: string | null;
};

export type ConviteCriado = { parceiro_id: string; convite: string; expira_em: string };

export type Saque = {
  id: string;
  parceiro_id: string;
  valor_centavos: number;
  vendas: number;
  pix_tipo: TipoDePix;
  pix_chave: string;
  situacao: "aguardando" | "pago";
  pedido_em: string;
  pago_em: string | null;
};

export type VendaDoSaque = {
  numero: number;
  confirmado_em: string;
  codigo: string;
  plano_nome: string;
  total_centavos: number;
  bonus_centavos: number;
};

export type Interessado = {
  id: string;
  nome: string;
  whatsapp: string;
  divulga: Divulga;
  situacao: "novo" | "em_conversa" | "virou_parceiro" | "descartado";
  criado_em: string;
};

export type PlanoDoPainel = {
  codigo: Plano;
  nome: string;
  preco_centavos: number;
  a_venda: boolean;
};

export type Ajustes = {
  plano_destaque: Plano;
  teste_ligado: boolean;
  teste_dias: number;
  aviso_dias: number;
  desconto_padrao: number;
  bonus_padrao: number;
  whatsapp_suporte: string | null;
  email_recibos: string | null;
  pagina_assinatura: string;
  pix_chave: string | null;
  pix_nome: string;
  cancelar_apos_horas: number;
};

export type Venda = {
  numero: number;
  criado_em: string;
  tv: string;
  plano: string;
  total_centavos: number;
  bonus_centavos: number | null;
  situacao:
    | "nao_pago"
    | "esperando_cliente"
    | "recebido"
    | "aguardando_pagamento"
    | "disponivel"
    | "libera_em";
  libera_em: string | null;
};
