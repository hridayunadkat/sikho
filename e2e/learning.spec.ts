import { expect, test } from "@playwright/test";

test("guest can onboard and start a lesson", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("What should we call you?").fill("Mira");
  await page.getByRole("button", { name: /Complete beginner/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Talk with family" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Phonetic first/ }).click();
  await page.getByRole("button", { name: "Start learning" }).click();

  await expect(page.getByRole("heading", { name: "Kem cho, Mira?" })).toBeVisible();
  await page.getByRole("link", { name: /Start lesson/ }).click();
  await expect(
    page.getByRole("heading", { name: "Learn this phrase" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add star" }).click();
  await expect(page.getByRole("button", { name: "Remove star" })).toBeVisible();
  await page
    .getByRole("button", { name: "Reveal English meaning" })
    .click();
  await expect(page.getByTestId("lesson-flashcard-flipper")).toHaveCSS(
    "transform",
    /matrix3d/,
  );
  await expect(
    page.getByRole("button", { name: "Show spoken Gujarati" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Known" }).click();
  await page.reload();
  await expect(page.getByText(/New phrase/)).toBeVisible();
});

test("conversation lesson advances from drills into guided dialogue", async ({
  page,
}) => {
  await page.goto("/lesson/lesson-21");
  await page.getByRole("button", { name: "Known" }).click();
  await page.getByRole("button", { name: "Known" }).click();

  await page.getByRole("button", { name: "Hello!", exact: true }).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("button", { name: "How are you?", exact: true }).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page
    .getByPlaceholder("Type without a Gujarati keyboard")
    .fill("namaste");
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Guided conversation")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Meeting a neighbor" })).toBeVisible();
});

test("vocabulary supports persistent custom flashcards", async ({ page }) => {
  await page.goto("/vocabulary");
  await expect(
    page.getByText("41 flashcards · 0 learned in lessons"),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");

  await page.getByRole("button", { name: "Add flashcard" }).first().click();
  await page.getByLabel("Phonetic Gujarati").fill("kem cho mitra");
  await page
    .getByRole("textbox", { name: "English meaning" })
    .fill("How are you, friend?");
  await page.getByRole("button", { name: "Add flashcard" }).last().click();

  await expect(
    page.getByText("42 flashcards · 0 learned in lessons"),
  ).toBeVisible();
  const addedCard = page.getByRole("button", { name: "Reveal English meaning" });
  await expect(addedCard.getByText("kem cho mitra")).toBeVisible();
  await addedCard.click();
  await expect(
    page
      .getByRole("button", { name: "Show Gujarati phrase" })
      .getByText("How are you, friend?"),
  ).toBeVisible();
  await expect(page.getByTestId("flashcard-flipper")).toHaveCSS(
    "transform",
    /matrix3d/,
  );
  await page.getByRole("tab", { name: "Vocab" }).click();
  await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
  const customEntry = page
    .locator("article")
    .filter({ hasText: "kem cho mitra" });
  await expect(customEntry.getByText("New")).toBeVisible();
  await customEntry.getByRole("button", { name: "Add star" }).click();
  await page.getByRole("button", { name: "starred" }).click();
  await expect(customEntry.getByText("New")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Previous flashcard" }).click();
  await expect(
    page
      .getByRole("button", { name: "Reveal English meaning" })
      .getByText("kem cho mitra"),
  ).toBeVisible();
});

test("lesson phrases automatically populate the flashcard deck", async ({
  page,
}) => {
  await page.goto("/lesson/lesson-01");
  await page.getByRole("button", { name: "Known" }).click();
  await expect(page.getByText("New phrase 2 of 5")).toBeVisible();

  await page.goto("/vocabulary");
  await expect(
    page.getByText("46 flashcards · 5 learned in lessons"),
  ).toBeVisible();
  await expect(page.getByText(/Learned in lesson ·/)).toBeVisible();

  await page.getByRole("tab", { name: "Vocab" }).click();
  await expect(page.getByText("namastē", { exact: true })).toBeVisible();
  await expect(page.getByText("Review due words")).toHaveCount(0);
});

test("flashcards keep learning status separate from starring", async ({ page }) => {
  await page.goto("/vocabulary");
  const card = page.getByRole("button", { name: "Reveal English meaning" });
  await page
    .getByRole("button", { name: "Still learning", exact: true })
    .click();

  await expect(card.getByText("hu calé bhanvano chu")).toBeVisible();
  await page.getByRole("button", { name: "Previous flashcard" }).click();
  const learningEntry = page
    .locator("article")
    .filter({ hasText: "nothu / nathi / nai hasé" });
  await expect(page.getByTestId("flashcard-star")).toHaveAccessibleName(
    "Add star",
  );
  await expect(page.getByTestId("flashcard-front")).toHaveCSS(
    "border-color",
    "rgb(255, 107, 74)",
  );
  await page.getByTestId("flashcard-star").click();
  await expect(page.getByTestId("flashcard-front")).toHaveCSS(
    "border-color",
    "rgb(244, 186, 68)",
  );
  await page.getByRole("tab", { name: "Vocab" }).click();
  await expect(learningEntry.getByText("Still learning")).toBeVisible();
  await page.getByRole("button", { name: "starred" }).click();
  await expect(learningEntry.getByLabel("Remove star")).toBeVisible();

  await page.getByRole("tab", { name: "Flashcards" }).click();
  await page.getByTestId("flashcard-star").click();
  await page.getByRole("button", { name: "Known" }).click();
  await expect(card.getByText("hu calé bhanvano chu")).toBeVisible();
  await page.getByRole("button", { name: "Previous flashcard" }).click();
  await expect(page.getByTestId("flashcard-front")).toHaveCSS(
    "border-color",
    "rgb(31, 136, 119)",
  );
});

test("first role-play choice can be selected and submitted", async ({ page }) => {
  await page.goto("/lesson/lesson-30");
  await page.getByRole("button", { name: "Known" }).click();
  await page.getByRole("button", { name: "Known" }).click();
  await expect(
    page.getByRole("heading", { name: /What does “āvjo\.” mean\?/ }),
  ).toBeVisible();

  for (const answer of ["Goodbye.", "See you again."]) {
    await page.getByRole("button", { name: answer, exact: true }).click();
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page
    .getByPlaceholder("Type without a Gujarati keyboard")
    .fill("aavjo");
  await page.getByRole("button", { name: "Check answer" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /āvjo\./ }).click();
  await page.getByRole("button", { name: "Check response" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /farī maḷīe\./ }).click();
  await page.getByRole("button", { name: "Check response" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByText("Unit role-play")).toBeVisible();
  await page.getByRole("button", { name: /farī maḷīe\./ }).click();
  await expect(page.getByRole("button", { name: "Check response" })).toBeEnabled();
  await page.getByRole("button", { name: "Check response" }).click();
  await expect(page.getByRole("button", { name: "Finish lesson" })).toBeEnabled();
});

test("review session does not skip a card after rescheduling", async ({ page }) => {
  await page.goto("/lesson/lesson-01");
  await expect(
    page.getByRole("heading", { name: "Learn this phrase" }),
  ).toBeVisible();
  await page.goto("/review?mode=due");

  await expect(page.getByText("1/5")).toBeVisible();
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: "Good", exact: true }).click();
  await expect(page.getByText("2/5")).toBeVisible();
});

test("profile shows the deployed build timestamp", async ({ page }) => {
  await page.goto("/profile");
  await expect(page.getByText("Last updated")).toBeVisible();
  const timestamp = page.locator("time");
  await expect(timestamp).toHaveAttribute("datetime", /\d{4}-\d{2}-\d{2}T/);
  await expect(timestamp).toContainText(
    /Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday/,
  );
});
