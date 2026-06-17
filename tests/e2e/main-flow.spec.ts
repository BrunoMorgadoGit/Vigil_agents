import { expect, test } from "@playwright/test";

/**
 * E2E – Fluxo principal do Vigil Agent OS
 *
 * Cobre o ciclo completo de vida de um lead:
 *   1.  Abrir landing page
 *   2.  Cadastrar novo lead
 *   3.  Ir para dashboard
 *   4.  Ver lead na tabela
 *   5.  Abrir perfil do lead
 *   6.  Enriquecer lead
 *   7.  Gerar mensagem pré-evento
 *   8.  Aprovar mensagem
 *   9.  Marcar como confirmado
 *   10. Marcar como presente
 *   11. Gerar follow-up pós-evento
 *   12. Solicitar reunião
 *   13. Marcar reunião como agendada
 *   14. Validar se dashboard atualizou métricas
 *
 * Pré-requisitos:
 *   - Postgres rodando (docker-compose up)
 *   - Schema E2E preparado (npm run pretest:e2e)
 *   - LLM_PROVIDER=mock
 */

function uniqueEmail() {
  return `e2e.ciso.${Date.now()}@riskglobal.com`;
}

/** Extrai o valor numérico de um metric-card pelo label. */
async function getMetricNumericValue(page: import("@playwright/test").Page, label: string): Promise<number> {
  const card = page.locator(".metric-card").filter({ hasText: label }).first();
  await expect(card).toBeVisible({ timeout: 10_000 });
  const raw = await card.locator(".metric-value").innerText();
  return parseInt(raw.replace(/[^0-9]/g, ""), 10);
}

test.describe("Fluxo principal do Vigil Agent OS", () => {
  const leadName = "E2E Mariana Castro";
  const leadEmail = uniqueEmail();
  const leadJobTitle = "CISO";
  const leadCompany = "RiskGlobal Corp";

  test("ciclo completo: captura → funil → dashboard", async ({ page }) => {
    page.on("console", (msg) => console.log(`[BROWSER LOG] ${msg.text()}`));
    page.on("pageerror", (err) => console.log(`[BROWSER EXCEPTION] ${err.message}`));

    // ─── Step 1 · Abrir landing page ───────────────────────────────
    await test.step("1. Abrir landing page", async () => {
      await page.goto("/");
      await expect(page.getByRole("heading", { name: "Vigil Summit", exact: true })).toBeVisible();
      await expect(page.getByText("Inscrição para o Vigil Summit")).toBeVisible();
    });

    // ─── Step 2 · Cadastrar novo lead ──────────────────────────────
    await test.step("2. Cadastrar novo lead", async () => {
      await page.getByLabel("Nome completo").fill(leadName);
      await page.getByLabel("E-mail corporativo").fill(leadEmail);
      await page.getByLabel("WhatsApp (opcional)").fill("+55 11 95555-0101");
      await page.getByLabel("Cargo").fill(leadJobTitle);
      await page.getByLabel("Empresa").fill(leadCompany);
      await page.getByLabel("LinkedIn (opcional)").fill("https://www.linkedin.com/in/e2e-mariana-castro");
      await page.getByLabel("Área de maior interesse").selectOption("SOC 2");
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: /Solicitar Participação/ }).click();

      await expect(page.getByText(/Inscrição Recebida!/)).toBeVisible({ timeout: 10_000 });
    });

    // ─── Step 3 · Ir para dashboard ────────────────────────────────
    await test.step("3. Ir para dashboard", async () => {
      await page.goto("/dashboard");
      
      // Validates auth redirection to /login
      await expect(page.getByRole("heading", { name: "Vigil Agent OS" })).toBeVisible();
      
      // Logs in with the seeded admin credentials
      await page.getByLabel("E-mail").fill("admin@vigil.ai");
      await page.getByLabel("Senha").fill("admin123");
      await page.getByRole("button", { name: /Entrar/ }).click();

      await expect(page.getByRole("heading", { name: "Dashboard Operacional" })).toBeVisible();
    });

    // ─── Step 4 · Ver lead na tabela ───────────────────────────────
    let leadRow: import("@playwright/test").Locator;
    await test.step("4. Ver lead na tabela", async () => {
      await page.goto("/leads");
      await expect(page.getByRole("heading", { name: "Lista de Leads" })).toBeVisible();

      leadRow = page.locator("tr").filter({ hasText: leadEmail });
      await expect(leadRow).toBeVisible({ timeout: 10_000 });
      await expect(leadRow.getByText(leadName)).toBeVisible();
      await expect(leadRow.getByText(leadCompany)).toBeVisible();
    });

    // ─── Step 5 · Abrir perfil do lead ─────────────────────────────
    await test.step("5. Abrir perfil do lead", async () => {
      // The aria-label is missing in the new UI, use the href to click
      await leadRow.getByRole("link").last().click();
      await expect(page.getByRole("heading", { name: leadName })).toBeVisible();
      await expect(page.getByText("Dados básicos")).toBeVisible();
      await expect(page.getByText(leadEmail)).toBeVisible();
      // Status inicial: Novo lead
      await expect(page.getByText("Novo lead").first()).toBeVisible();
    });

    // ─── Step 6 · Enriquecer lead ──────────────────────────────────
    await test.step("6. Enriquecer lead", async () => {
      await page.getByRole("button", { name: /Enriquecer lead/ }).click();
      await expect(page.getByText("Executive").first()).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText("Enriquecido").first()).toBeVisible();
      await expect(page.getByText("Enriquecimento de dados")).toBeVisible();
    });

    // ─── Step 7 · Gerar mensagem pré-evento ────────────────────────
    await test.step("7. Gerar mensagem pre-evento", async () => {
      await page.getByRole("button", { name: /Gerar mensagem pré-evento/ }).click();
      const draftEditor = page.getByLabel("Conteúdo (Human-in-the-loop)");
      await expect(draftEditor).toBeVisible({ timeout: 15_000 });
      await expect(draftEditor).toContainText("Vigil Summit");
      await expect(page.getByText("Regua pre-evento").first()).toBeVisible();
    });

    // ─── Step 8 · Aprovar mensagem ─────────────────────────────────
    await test.step("8. Aprovar mensagem", async () => {
      await page.getByRole("button", { name: /Aprovar mensagem/ }).click();
      // A UI agora diz "Mensagem aprovada"
      await expect(page.getByRole("button", { name: /Mensagem aprovada/ })).toBeVisible({ timeout: 10_000 });
    });

    // ─── Step 9 · Marcar como confirmado ───────────────────────────
    await test.step("9. Marcar como confirmado", async () => {
      await page.getByRole("button", { name: /Confirmar presença/ }).click();
      await expect(page.getByText("Confirmado").first()).toBeVisible({ timeout: 10_000 });
    });

    // ─── Step 10 · Marcar como presente ────────────────────────────
    await test.step("10. Marcar como presente", async () => {
      await page.getByRole("button", { name: /Marcar como presente/ }).click();
      // O StatusPill deve renderizar "Presente"
      await expect(page.getByText("Presente").first()).toBeVisible({ timeout: 10_000 });
    });

    // ─── Step 11 · Gerar follow-up pós-evento ──────────────────────
    await test.step("11. Gerar follow-up pós-evento", async () => {
      await page.getByRole("button", { name: /Gerar follow-up pós-evento/ }).click();
      const draftEditor = page.getByLabel("Conteúdo (Human-in-the-loop)");
      await expect(draftEditor).toBeVisible({ timeout: 15_000 });
      await expect(draftEditor).toContainText("Vigil Summit");
      // O StatusPill deve renderizar "Follow-up pós-evento"
      await expect(page.getByText("Follow-up pos-evento").first()).toBeVisible();
    });

    // ─── Step 12 · Solicitar reunião ───────────────────────────────
    await test.step("12. Solicitar reunião", async () => {
      await page.getByRole("button", { name: /^Solicitar reunião$/ }).click();
      // O StatusPill deve renderizar "Reunião solicitada"
      await expect(page.getByText("Reuniao solicitada").first()).toBeVisible({ timeout: 10_000 });
      // A seção de reuniões deve mostrar status "requested"
      await expect(page.getByText("requested").first()).toBeVisible();
    });

    // ─── Step 13 · Marcar reunião como agendada ────────────────────
    await test.step("13. Marcar reunião agendada", async () => {
      await page.getByRole("button", { name: /Marcar reunião agendada/ }).click();
      // O StatusPill deve renderizar "Reunião agendada"
      await expect(page.getByText("Reuniao agendada").first()).toBeVisible({ timeout: 10_000 });
      // A seção de reuniões deve mostrar status "scheduled"
      await expect(page.getByText("scheduled").first()).toBeVisible();
    });

    // ─── Step 14 · Validar se dashboard atualizou métricas ────────
    await test.step("14. Validar se dashboard atualizou métricas", async () => {
      await page.goto("/dashboard");
      await expect(page.getByRole("heading", { name: "Dashboard Operacional" })).toBeVisible();

      // Valida que as métricas existem e têm valores consistentes
      const totalLeads = await getMetricNumericValue(page, "Total de leads");
      expect(totalLeads).toBeGreaterThanOrEqual(9); // 8 do seed + pelo menos 1 novo

      const meetingsScheduled = await getMetricNumericValue(page, "Reuniões agendadas");
      expect(meetingsScheduled).toBeGreaterThanOrEqual(1);

      const meetingConversion = await getMetricNumericValue(page, "Conversão p/ reunião");
      expect(meetingConversion).toBeGreaterThan(0);

      // Verifica que o lead aparece com o status atualizado na tabela do dashboard ou na lista completa
      await page.goto("/leads");
      const updatedRow = page.locator("tr").filter({ hasText: leadEmail });
      await expect(updatedRow).toBeVisible();
      await expect(updatedRow.getByText("Reuniao agendada")).toBeVisible();
    });
  });
});
