import { expect, test } from "@playwright/test";

test("guest can onboard and start a lesson", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("What should we call you?").fill("Mira");
  await page.getByRole("button", { name: /Complete beginner/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Talk with family" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Gujarati \+ phonetic/ }).click();
  await page.getByRole("button", { name: "Start learning" }).click();

  await expect(page.getByRole("heading", { name: "Kem cho, Mira?" })).toBeVisible();
  await page.getByRole("link", { name: /Start today’s lesson/ }).click();
  await expect(
    page.getByRole("heading", { name: "Listen and get familiar" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();
  await page.reload();
  await expect(page.getByText(/New phrase/)).toBeVisible();
});
