import type { Divulga } from "@/lib/dados/tipos";

/** Como a pessoa pretende divulgar, com o texto do formulário. */
export const DIVULGA: { valor: Divulga; titulo: string }[] = [
  { valor: "vendo_listas", titulo: "Vendo listas de IPTV" },
  { valor: "instalo_tvs", titulo: "Instalo ou configuro TVs e aparelhos" },
  { valor: "redes_sociais", titulo: "Divulgo nas redes sociais ou em grupos" },
  { valor: "loja", titulo: "Tenho loja ou assistência técnica" },
  { valor: "outro", titulo: "Outro jeito" },
];

export const comoDivulga = (valor: Divulga) =>
  DIVULGA.find((opcao) => opcao.valor === valor)?.titulo ?? valor;
