import { defineConfig } from "@playwright/test";

const porta = 3210;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${porta}`,
    // Usa o navegador já instalado. Outro: CANAL=chrome npm run test:e2e
    channel: process.env.CANAL ?? "msedge",
  },
  projects: [
    { name: "computador", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "celular",
      use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
  ],
  webServer: {
    command: "npm run start",
    port: porta,
    reuseExistingServer: true,
  },
});
