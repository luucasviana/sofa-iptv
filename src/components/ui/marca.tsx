import { classes } from "@/lib/classes";

const POLTRONA =
  "M31 19 Q60 24 89 19 Q96 18.5 95.5 25.5 L90.4 57.4 A16 16 0 0 1 84 88 L80 103 Q77.5 106 75 103 L73 88 H47 L45 103 Q42.5 106 40 103 L36 88 A16 16 0 0 1 29.6 57.4 L24.5 25.5 Q24 18.5 31 19 Z";

/** Logo em uma linha: ladrilho com a poltrona, SOFÁ na fonte da marca e IPTV fino. A legenda diz em que parte se está. */
export function Marca({ className, legenda }: { className?: string; legenda?: string }) {
  return (
    <span
      role="img"
      aria-label={legenda ? `SofáIPTV, ${legenda}` : "SofáIPTV"}
      className={classes("inline-flex items-center gap-2.5", className)}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-cartao bg-principal">
        <svg width="24" height="26" viewBox="14 13 92 98" aria-hidden="true">
          <path
            d={POLTRONA}
            className="fill-tinta stroke-tinta"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M52 35 L52 61 L74 48 Z"
            className="fill-principal stroke-principal"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span aria-hidden="true" className="flex flex-col gap-1">
        <span className="flex items-baseline gap-1.5 leading-none">
          <span className="font-logo text-marca leading-none text-forte">SOFÁ</span>
          <span className="text-destaque leading-none text-principal">IPTV</span>
        </span>
        {legenda && <span className="text-mini leading-none text-apoio">{legenda}</span>}
      </span>
    </span>
  );
}

/** Só a poltrona, sem o ladrilho. */
export function Poltrona({ className }: { className?: string }) {
  return (
    <svg viewBox="14 13 92 98" aria-hidden="true" className={className}>
      <path
        d={POLTRONA}
        className="fill-principal stroke-principal"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M52 35 L52 61 L74 48 Z"
        className="fill-tinta stroke-tinta"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}
