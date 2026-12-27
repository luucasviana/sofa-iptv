/** Toda recusa chega à tela como esta classe, com uma frase pronta em português. */
export class Recusa extends Error {
  codigo: string;
  /** Vem com "pedido_em_conferencia": qual pedido já está esperando. */
  numero?: number;
  constructor(codigo: string, mensagem?: string, numero?: number) {
    super(mensagem ?? FRASES[codigo] ?? "Algo deu errado. Tente de novo.");
    this.codigo = codigo;
    this.numero = numero;
  }
}

const FRASES: Record<string, string> = {
  codigo_ou_chave: "O código ou a chave não conferem. Veja os dois na sua TV e digite de novo.",
  muitas_tentativas: "Foram muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  lista_invalida: "Os dados da lista não puderam ser salvos. Confira e envie de novo.",
  sem_lista: "Esta TV ainda não tem lista cadastrada.",
  plano_indisponivel: "Este plano não está à venda agora. Escolha outro.",
  ja_vitalicio: "Esta TV já tem o plano Vitalício. Não precisa pagar de novo.",
  cupom_invalido: "Este cupom não existe ou está pausado. Confira se digitou certo.",
  cupom_so_na_primeira_compra:
    "O cupom vale só na primeira compra de cada TV, e esta TV já comprou. Tire o cupom para continuar.",
  nome_invalido: "Digite o nome, com pelo menos 2 letras.",
  email_invalido: "Digite um e-mail completo, como nome@example.com.",
  whatsapp_invalido: "Digite o celular com DDD, só com números.",
  divulga_invalido: "Escolha como você pretende divulgar.",
  pedido_em_conferencia:
    "Você já avisou que pagou um pedido desta TV. Espere a conferência antes de fazer outro.",
  pedido_nao_encontrado: "Não achamos nenhum pedido desta TV.",
  pedido_cancelado: "Este pedido foi cancelado. Faça outro para assinar.",
  convite_invalido: "Este link de convite não existe. Peça um novo para quem enviou.",
  convite_usado: "Este convite já foi usado. Entre no painel com o seu celular e a sua senha.",
  convite_vencido: "Este convite venceu. Peça um novo para quem enviou.",
  falta_usuario: "Não foi possível criar o acesso. Tente de novo.",
  usuario_em_uso: "Este celular já tem acesso a um painel.",
  senha_nao_confere: "Celular ou senha não conferem. Confira e tente de novo.",
  sem_acesso: "Você não tem acesso a esta parte.",
  sem_banco: "O banco da demonstração não abriu. Recarregue a página para tentar de novo.",
};

// Regras do banco que chegam sem frase pronta: valor repetido (23505) e fora do limite (23514).
const REGRAS: Record<string, string> = {
  parceiros_cupom_key: "Já existe um parceiro com este cupom. Escolha outro código.",
  parceiros_whatsapp_key: "Já existe um parceiro com este WhatsApp.",
  parceiros_cupom_check: "O cupom precisa ter de 3 a 20 letras e números, sem espaço nem acento.",
  parceiros_nome_check: "Digite o nome, com pelo menos 2 letras.",
  parceiros_whatsapp_check: "Digite o celular com DDD, só com números.",
  parceiros_desconto_pct_check: "O desconto vai de 0% a 90%.",
  parceiros_bonus_pct_check: "O bônus vai de 0% a 90%.",
  planos_preco_centavos_check: "O preço vai de R$ 1,00 a R$ 10.000,00.",
  ajustes_teste_dias_check: "O teste vai de 1 a 90 dias.",
  ajustes_aviso_dias_check: "O aviso vai de 0 a 90 dias antes do fim.",
  ajustes_desconto_padrao_check: "O desconto padrão vai de 0% a 90%.",
  ajustes_bonus_padrao_check: "O bônus padrão vai de 0% a 90%.",
  ajustes_whatsapp_suporte_check: "Digite o WhatsApp de suporte com DDD, só com números.",
  ajustes_email_recibos_check: "Digite um e-mail completo, como nome@example.com.",
  ajustes_pix_chave_check: "A chave Pix pode ter até 77 letras e números.",
  ajustes_pix_nome_check: "O nome no Pix pode ter até 25 letras.",
  ajustes_cancelar_apos_horas_check: "O prazo vai de 1 a 720 horas.",
};

/** Erro que o banco estourou, na língua da tela. */
export function traduzir(erro: unknown): Recusa {
  if (erro instanceof Recusa) return erro;
  const {
    codigo = "",
    regra,
    message,
  } = erro as { codigo?: string; regra?: string; message: string };
  if (regra && REGRAS[regra]) return new Recusa(codigo, REGRAS[regra]);
  if (codigo === "23502") return new Recusa(codigo, "Falta preencher algum campo.");
  if (codigo.startsWith("22")) return new Recusa(codigo, "Algum valor está fora do limite.");
  // As funções do banco já respondem em português. O que é do próprio Postgres vem em inglês.
  if (codigo === "P0001" || codigo === "P0002") return new Recusa(codigo, message);
  if (codigo === "42501") return new Recusa("sem_acesso");
  return new Recusa(codigo);
}
