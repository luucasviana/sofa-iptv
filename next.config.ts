import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // O next dev cria um AGENTS.md sozinho. Aqui ele não entra sem alguém decidir.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // As miniaturas já saem no tamanho certo de scripts/gerar-miniaturas.mjs.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default config;
