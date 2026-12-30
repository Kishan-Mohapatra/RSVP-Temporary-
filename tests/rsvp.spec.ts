import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).last();
async function open(p: Page, variant: string) {
  await p.goto("/preview/" + variant);
  await p.getByRole("button", { name: "Confirm attendance" }).first().click();
}
async function answer(p: Page, yes: boolean) {
  await p.getByRole("radio", { name: yes ? /^Yes,/ : /^No,/ }).check();
  await button(p, "Continue").click();
}
for (const variant of ["wedding", "weekend", "individual"]) {
  const cases =
    variant === "weekend"
      ? [
          [true, true],
          [true, false],
          [false, true],
          [false, false],
        ]
      : [[true], [false]];
  for (const answers of cases)
    test(variant + " " + answers.join("/"), async ({ page }) => {
      await open(page, variant);
      for (const yes of answers) await answer(page, yes);
      if (answers.some(Boolean)) {
        await expect(page.getByLabel("Full name")).toHaveValue("Asha Rao");
        await button(page, "Continue").click();
        await page
          .getByLabel("WhatsApp number", { exact: true })
          .fill("9876543210");
        await button(page, "Continue").click();
        await button(page, "Skip for now").click();
        if (variant !== "individual") {
          await page
            .getByRole("radio", { name: /^Two of us/ })
            .first()
            .check();
          if (answers.every(Boolean) && variant === "weekend") {
            const haldi = page.getByRole("group", {
              name: "Haldi guest count",
            });
            await expect(
              haldi.getByRole("radio", { name: /Two of us/ }),
            ).toBeChecked();
            await haldi.getByRole("radio", { name: /Just me/ }).check();
          }
          await button(page, "Continue").click();
        }
        await page.getByRole("radio", { name: /^At a hotel/ }).check();
        await button(page, "Continue").click();
        await button(page, "Skip for now").click();
        await button(page, "Skip for now").click();
        await expect(page.getByRole("dialog")).toContainText("+919876543210");
        await expect(page.getByRole("dialog")).toContainText(
          "At a hotel or guest house",
        );
        await button(page, "Confirm RSVP").click();
        await expect(page.getByRole("dialog").locator("article")).toHaveCount(
          answers.filter(Boolean).length,
        );
      } else {
        await button(page, "Submit regrets").click();
      }
      await button(page, "Back to invitation").click();
      await page.getByRole("button", { name: "Manage RSVP" }).first().click();
      await button(page, "Edit my RSVP").click();
      await expect(
        page.getByRole("radio", { name: answers[0] ? /^Yes,/ : /^No,/ }),
      ).toBeChecked();
      await page.reload();
      await expect(
        page.getByRole("button", { name: "Confirm attendance" }).first(),
      ).toBeVisible();
    });
}
test("validation, date order, back and discard", async ({ page }) => {
  await open(page, "individual");
  await button(page, "Continue").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Choose",
  );
  await answer(page, true);
  await page.getByLabel("Full name").fill("  ");
  await button(page, "Continue").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "name",
  );
  await page.getByLabel("Full name").fill("Test Guest");
  await button(page, "Continue").click();
  await page.getByLabel("WhatsApp number", { exact: true }).fill("123");
  await button(page, "Continue").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "valid WhatsApp",
  );
  await page.getByLabel("WhatsApp number", { exact: true }).fill("9876543210");
  await button(page, "Continue").click();
  await page.getByLabel("Email address").fill("bad");
  await button(page, "Continue").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "valid email",
  );
  await button(page, "Skip for now").click();
  await button(page, "Skip for now").click();
  await page.getByLabel("Arrival date").fill("2027-01-31");
  await button(page, "Continue").click();
  await page.getByLabel("Departure date").fill("2027-01-30");
  await button(page, "Continue").click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "after",
  );
  await button(page, "‹ Back").click();
  await expect(page.getByLabel("Arrival date")).toHaveValue("2027-01-31");
  await page.keyboard.press("Escape");
  await button(page, "Keep editing").click();
  await expect(page.getByLabel("Arrival date")).toHaveValue("2027-01-31");
  await button(page, "Close ×").click();
  await button(page, "Discard changes").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Confirm attendance" }).first(),
  ).toBeFocused();
});
test("wedding payload, calendar and invalid link", async ({
  page,
  request,
}) => {
  expect(
    (await (await request.get("/preview/wedding")).text()).toLowerCase(),
  ).not.toContain("haldi");
  await page.goto("/preview/wedding");
  await expect(
    page.getByRole("link", { name: "Open in Google Maps ↗" }),
  ).toHaveAttribute("href", "https://maps.app.goo.gl/qewGCJwThFxg8mev5");
  await page.getByText("Add to calendar", { exact: true }).click();
  await expect(
    page.getByRole("link", { name: /Google Calendar/ }),
  ).toHaveAttribute("href", /20270131T033000Z%2F20270131T100000Z/);
  const download = page.waitForEvent("download");
  await button(page, "Download .ics").click();
  expect((await download).suggestedFilename()).toBe("wedding.ics");
  // An unusable token lands on the help screen, never on guest content.
  await page.goto("/i/unknown");
  await expect(page).toHaveURL(/\/invalid$/);
  await expect(page.getByRole("heading")).toHaveText(
    "This invitation link isn’t working.",
  );
});
for (const width of [320, 360, 390, 430, 1280])
  test("layout at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/preview/wedding");
    await page.evaluate(() => document.fonts.ready);
    if (width === 390) {
      const cover = await page
        .locator("img.cover-photo")
        .evaluate((image) => ({
          loaded: (image as HTMLImageElement).naturalWidth > 0,
          width: Math.round(image.getBoundingClientRect().width),
        }));
      expect(cover.loaded).toBe(true);
      expect(cover.width).toBe(390);
      await page.screenshot({ path: test.info().outputPath("invitation.png") });
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Confirm attendance" })
      .first()
      .click();
    await expect(button(page, "Continue")).toBeInViewport();
    if (width === 390)
      await page.screenshot({ path: test.info().outputPath("attendance.png") });
    expect(
      await page
        .getByRole("dialog")
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    ).toBe(true);
  });

// A browser always sends Origin on a write. These two routes used to treat a
// missing header as same-origin, which let any script straight through.
for (const path of ["/api/rsvp/public", "/api/rsvp"])
  test("a write to " + path + " with no Origin is refused", async ({
    request,
  }) => {
    const response = await request.post(path, { data: {} });
    expect(response.status()).toBe(403);
    expect((await response.json()).code).toBe("bad_origin");
  });

test("a write with a foreign Origin is refused", async ({ request }) => {
  const response = await request.post("/api/rsvp/public", {
    data: {},
    headers: { origin: "https://not-the-wedding.example" },
  });
  expect(response.status()).toBe(403);
});
