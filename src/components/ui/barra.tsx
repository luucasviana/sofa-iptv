/** Barra de quanto uma parte representa do todo. O número vai sempre escrito junto. */
export function Barra({ porcento }: { porcento: number }) {
  return (
    <span aria-hidden="true" className="block h-2 overflow-hidden rounded-pilula bg-borda-suave">
      <span
        className="block h-full rounded-pilula bg-principal"
        style={{ width: `${Math.min(100, Math.max(0, porcento))}%` }}
      />
    </span>
  );
}
