import { expect, test } from "@playwright/test";

test.describe("Anclora Identity OIDC contract", () => {
  test("unauthenticated dashboard access reaches the branded Identity sign-in screen", async ({ page }) => {
    const response = await page.goto("/dashboard/chat");
    await expect(page).toHaveURL(/\/login\?next=/);
    await expect(page.getByRole("link", { name: "Continuar con Anclora Identity" })).toBeVisible();
    expect(response?.status()).toBe(200);
  });

  test("an Identity access denial is presented as a recoverable sign-in state", async ({ page }) => {
    await page.goto("/login?error=identity_access_denied");
    await expect(page.getByRole("alert")).toContainText("No se pudo completar el acceso a Advisor AI");
    await expect(page.getByRole("link", { name: "Continuar con Anclora Identity" })).toBeVisible();
  });
});
