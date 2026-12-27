import Link from "next/link";
import type { ComponentProps } from "react";
import { classes } from "@/lib/classes";

/** Link sublinhado no meio ou embaixo de um bloco, com altura de toque. */
export function LinkTexto({ className, ...resto }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={classes(
        "inline-flex min-h-11 items-center gap-1.5 text-corpo text-texto underline underline-offset-4 hover:text-forte",
        className,
      )}
      {...resto}
    />
  );
}
