// Links que a pessoa copia e manda para alguém. Na demonstração eles apontam para este mesmo endereço,
// para abrirem de verdade no navegador de quem copiou.

export type Endereco = { completo: string; escrito: string };

function daqui(caminho: string): Endereco {
  return { completo: `${location.origin}${caminho}`, escrito: `${location.host}${caminho}` };
}

export const linkDoCupom = (cupom: string) => daqui(`/c/${cupom}`);
export const linkDoConvite = (convite: string) => daqui(`/convite/${convite}`);
