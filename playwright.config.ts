import { defineConfig, devices } from "@playwright/test";

try {
  process.loadEnvFile(".env.local");
} catch {}

export default defineConfig({
  testDir: "testes",
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  reporter: "list",
  use: { actionTimeout: 8_000, baseURL: "http://localhost:3295", locale: "pt-BR", timezoneId: "America/Sao_Paulo" },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["iPhone 15"] } },
  ],
  webServer: { command: "npm run dev", url: "http://localhost:3295", reuseExistingServer: true },
});
