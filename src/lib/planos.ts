import type { Plano } from "@/lib/dados/tipos";

export const NOME_DO_PLANO: Record<Plano, string> = {
  mensal: "Mensal",
  anual: "Anual",
  vitalicio: "Vitalício",
};

export const DURACAO: Record<Plano, string> = {
  mensal: "1 mês de acesso",
  anual: "1 ano de acesso",
  vitalicio: "Pague uma vez, sem data de fim",
};
