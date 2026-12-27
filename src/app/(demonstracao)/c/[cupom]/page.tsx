import type { Metadata } from "next";
import { SiteDoParceiro } from "@/components/site/indicacao";

export const metadata: Metadata = {
  title: "Indicação de parceiro",
  robots: { index: false },
};

export default async function Indicacao({ params }: PageProps<"/c/[cupom]">) {
  const { cupom } = await params;
  return <SiteDoParceiro cupom={decodeURIComponent(cupom)} />;
}
