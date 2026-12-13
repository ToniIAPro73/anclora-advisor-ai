import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const issuer = process.env.E2E_IDENTITY_ISSUER;
const qaAccounts = [
  { email: process.env.E2E_IDENTITY_QA_EMAIL_A, password: process.env.E2E_IDENTITY_QA_PASSWORD_A },
  { email: process.env.E2E_IDENTITY_QA_EMAIL_B, password: process.env.E2E_IDENTITY_QA_PASSWORD_B },
];

test.use({ trace: "off", screenshot: "off", video: "off" });

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login?next=/dashboard/chat");
  const consent = page.getByRole("button", { name: /Rechazar opcionales|Reject optional/ });
  await consent.click({ timeout: 5_000 }).catch((error: unknown) => {
    if (!(error instanceof Error) || error.name !== "TimeoutError") throw error;
  });
  await page.getByRole("link", { name: /Continuar con Anclora Identity|Continue with Anclora Identity/ }).click();
  await page.waitForURL((url) => url.origin === new URL(issuer!).origin && url.pathname.startsWith("/interaction/"));
  await page.locator("#email").fill(email);
  try {
    await page.locator("#password").fill(password);
  } catch {
    throw new Error("Identity did not accept password input for the QA sign-in");
  }
  await page.getByRole("button", { name: /Iniciar sesión|Sign in/i }).click();
  await page.waitForURL("**/dashboard/chat");
  const response = await page.request.get("/api/auth/session");
  expect(response.status()).toBe(200);
  const { user } = await response.json();
  expect(user.email === email.toLowerCase(), "Advisor signed in the expected QA account").toBe(true);
  expect(user.app_metadata.application_role).toBe("user");
  return user.id as string;
}

async function createConversation(page: Page) {
  const title = `QA Identity isolation ${randomUUID()}`;
  const response = await page.request.post("/api/chat/conversations", { data: { title } });
  expect(response.status()).toBe(200);
  const { conversation } = await response.json();
  expect(conversation.title).toBe(title);
  return conversation.id as string;
}

test("two direct Identity accounts keep separate Advisor permissions, data and sessions", async ({ browser, baseURL }, testInfo) => {
  test.skip(!issuer || qaAccounts.some(({ email, password }) => !email || !password),
    "Dedicated Identity QA credentials and the expected issuer are required");
  expect(qaAccounts[0]!.email!.toLowerCase() !== qaAccounts[1]!.email!.toLowerCase(), "Two distinct QA accounts are required").toBe(true);
  expect(qaAccounts[0]!.password !== qaAccounts[1]!.password, "The QA accounts must have separate passwords").toBe(true);

  const contexts = await Promise.all([browser.newContext({ baseURL }), browser.newContext({ baseURL })]);
  try {
    const [pageA, pageB] = await Promise.all(contexts.map((context) => context.newPage()));
    const [userA, userB] = await Promise.all(qaAccounts.map(({ email, password }, index) =>
      signIn(index === 0 ? pageA! : pageB!, email!, password!),
    ));
    expect(userA).not.toBe(userB);
    for (const context of contexts) {
      expect((await context.cookies(issuer!)).some((cookie) => cookie.name === "_session")).toBe(true);
    }

    const [conversationA, conversationB] = await Promise.all([createConversation(pageA!), createConversation(pageB!)]);
    for (const [page, own, other] of [[pageA!, conversationA, conversationB], [pageB!, conversationB, conversationA]] as const) {
      const list = await page.request.get("/api/chat/conversations");
      expect(list.status()).toBe(200);
      const { conversations } = await list.json();
      const ids = conversations.map((conversation: { id: string }) => conversation.id);
      expect(ids).toContain(own);
      expect(ids).not.toContain(other);
      expect((await page.request.get(`/api/chat/conversations/${other}`)).status()).toBe(404);
      expect((await page.request.patch(`/api/chat/conversations/${other}`, { data: { title: "QA isolation check" } })).status()).toBe(404);
      expect((await page.request.get("/api/admin/rag/status")).status()).toBe(403);
    }

    const logout = await pageA!.request.delete("/api/auth/session");
    expect(logout.status()).toBe(200);
    const { logoutUrl } = await logout.json();
    expect(new URL(logoutUrl).origin).toBe(new URL(issuer!).origin);
    await pageA!.goto(logoutUrl);
    const confirmLogout = pageA!.getByRole("button", { name: /^(Cerrar sesión|Sign out)$/i });
    if (new URL(pageA!.url()).origin === new URL(issuer!).origin) await confirmLogout.click();
    await pageA!.waitForURL((url) => url.origin === new URL(baseURL!).origin);

    expect((await pageA!.request.get("/api/auth/session")).status()).toBe(401);
    expect((await pageB!.request.get("/api/auth/session")).status()).toBe(200);
    expect((await contexts[0]!.cookies(issuer!)).some((cookie) => cookie.name === "_session")).toBe(false);
    expect((await contexts[1]!.cookies(issuer!)).some((cookie) => cookie.name === "_session")).toBe(true);
    expect((await pageB!.request.get(`/api/chat/conversations/${conversationB}`)).status()).toBe(200);
    testInfo.annotations.push({ type: "QA scope", description: "Two dedicated Identity subjects, local user roles, two synthetic conversations" });
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
});
