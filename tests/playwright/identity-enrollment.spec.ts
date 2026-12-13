import { spawnSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

// Real-mailbox enrollment and recovery for the two dedicated Advisor QA accounts.
// Needs E2E_IDENTITY_ISSUER, QA_MAILBOX_READER (path to qa_mailbox.py) and the
// E2E_IDENTITY_QA_* pairs from the authorized QA mechanism. Links are never logged.
const issuer = process.env.E2E_IDENTITY_ISSUER;
const reader = process.env.QA_MAILBOX_READER;
const accounts = {
  a: { email: process.env.E2E_IDENTITY_QA_EMAIL_A!, password: process.env.E2E_IDENTITY_QA_PASSWORD_A! },
  b: { email: process.env.E2E_IDENTITY_QA_EMAIL_B!, password: process.env.E2E_IDENTITY_QA_PASSWORD_B! },
};

test.use({ trace: "off", screenshot: "off", video: "off" });
test.describe.configure({ mode: "serial" });

function mailLink(to: string, subject: string, linkContains: string, since: number) {
  const run = spawnSync("python3", ["-I", reader!, "wait", "--to", to, "--subject", subject,
    "--link-contains", linkContains, "--since-epoch", String(since), "--timeout", "150", "--print-link"],
    { encoding: "utf8" });
  if (run.status !== 0) throw new Error(`Mailbox: ${run.stderr.split("\n").pop()}`);
  return run.stdout.trim();
}

async function fillNewPassword(page: Page, password: string) {
  await page.locator("#password").fill(password);
  await page.locator("#confirm-password").fill(password);
}

async function enroll(page: Page, { email, password }: { email: string; password: string }) {
  const since = Date.now() / 1000;
  await page.goto("/signup");
  await page.locator("#email").fill(email);
  await page.getByRole("button", { name: /Verificar mi correo|Verify my email/ }).click();
  await expect(page.getByText(/recibirás un enlace|you.ll receive a/i)).toBeVisible();
  await page.goto(mailLink(email, "", "/verify", since));
  await page.locator("#display-name").fill("QA Advisor");
  await fillNewPassword(page, password);
  await page.getByRole("button", { name: /Crear cuenta|Create account/ }).click();
  await expect(page.getByText(/Ya puedes iniciar sesión|You can now sign in/)).toBeVisible();
}

test.skip(!issuer || !reader || !accounts.a.email || !accounts.b.email, "QA mailbox reader, issuer and credentials required");

for (const key of ["a", "b"] as const) {
  test(`enrolls ${key} with a real verification email`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL });
    try { await enroll(await context.newPage(), accounts[key]); } finally { await context.close(); }
  });
}

test("recovers account A once: old password, new password and replay", async ({ browser, baseURL }) => {
  const next = `${accounts.a.password}-r`;
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();
  try {
    await page.goto("/login");
    await page.getByRole("button", { name: /Rechazar opcionales|Reject optional/ }).click({ timeout: 3000 }).catch(() => {});
    await page.getByRole("link", { name: /Continuar con Anclora Identity|Continue with Anclora Identity/ }).click();
    await page.getByRole("link", { name: /Olvidaste|Forgot|contraseña|password/i }).first().click();
    const since = Date.now() / 1000;
    await page.locator("#email").fill(accounts.a.email);
    await page.getByRole("button", { name: /Enviar enlace|Send recovery link/ }).click();
    const link = mailLink(accounts.a.email, "", "/password/reset", since);
    await page.goto(link);
    await fillNewPassword(page, next);
    await page.getByRole("button", { name: /Guardar contraseña|Save password/ }).click();
    await page.goto(link);
    await fillNewPassword(page, `${next}-x`);
    await page.getByRole("button", { name: /Guardar contraseña|Save password/ }).click();
    await expect(page.getByText(/Solicita un enlace nuevo|Request a new link/).first()).toBeVisible();
    // Restore the original credential so the persistent account keeps its documented password.
    const since2 = Date.now() / 1000;
    await page.goto(`${issuer}/password/recover?client_id=anclora-advisor-ai`);
    await page.locator("#email").fill(accounts.a.email);
    await page.getByRole("button", { name: /Enviar enlace|Send recovery link/ }).click();
    await page.goto(mailLink(accounts.a.email, "", "/password/reset", since2));
    await fillNewPassword(page, accounts.a.password);
    await page.getByRole("button", { name: /Guardar contraseña|Save password/ }).click();
  } finally { await context.close(); }
});
