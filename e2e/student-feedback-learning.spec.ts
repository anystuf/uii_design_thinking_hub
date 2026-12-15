import { expect, test } from "@playwright/test";

test("feedback regression: demo quizzes are course-specific, explained, and color-coded correctly", async ({ page }) => {
  test.skip(!!process.env.E2E_BASE_URL, "Local fixture only");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo?course=foundations");
  await expect(page.getByText(/Students rarely use a renovated study area/)).toBeVisible();
  const foundationCorrect = page.getByRole("radio", { name: /Observe how students actually use the space/ });
  await foundationCorrect.check();
  await expect(page.getByRole("status").filter({ hasText: "Correct!" })).toBeVisible();
  await expect(foundationCorrect.locator("xpath=..")).toHaveClass(/bg-\[#e6f5ed\]/);

  await page.getByRole("button", { name: /Empathy & Research/ }).click();
  await expect(page.getByText(/Your team interviews students about academic stress/)).toBeVisible();
  await page.getByRole("radio", { name: /Record interviews and post them publicly/ }).check();
  await expect(page.getByRole("status").filter({ hasText: /Try again/ })).toContainText("Hint:");
  await page.getByRole("radio", { name: /Obtain consent, collect only needed information/ }).check();
  await expect(page.getByRole("status").filter({ hasText: "Correct!" })).toContainText("privacy");

  await page.getByRole("button", { name: /Writing unbiased notes/ }).click();
  await expect(page.getByText(/Empathy Map — observation vs assumption/)).toBeVisible();
  await page.getByRole("textbox", { name: "What the user says" }).fill("I walked across three buildings to find a study space.");
  await expect(page.getByRole("textbox", { name: "What the user says" })).toHaveValue(/three buildings/);
  await expect(page.getByText(/nothing is sent to the server/).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test("homepage infinity mode leads to the corresponding demo and preserves topic intent", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByTestId("uii-infinity-journey")).toBeVisible();
  expect(await page.getByTestId("uii-infinity-compact-path").getAttribute("d")).toBe(await page.getByTestId("uii-infinity-ribbon-path").getAttribute("d"));
  await page.getByRole("link", { name: /MODE \/ 01.*Empathize/ }).click();
  await expect(page).toHaveURL(/\/demo\?course=empathy/);
  await page.getByRole("link", { name: "Find real courses on this topic" }).click();
  await expect(page).toHaveURL(/\/learn\?topic=empathy/);
  await expect(page.getByRole("heading", { name: "Continue exploring Empathize" })).toBeVisible();
});

test("authenticated journey searches real course topics without enrolling or fabricating completion", async ({ page }) => {
  test.skip(!!process.env.E2E_BASE_URL, "Synthetic local fixture only");
  await page.addInitScript(() => localStorage.setItem("sb-example-auth-token", JSON.stringify({
    access_token: "fixture-token", refresh_token: "fixture-refresh",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: "fixture-student", email: "student@example.test" },
  })));
  let writes = 0;
  await page.route("http://localhost:4000/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (route.request().method() !== "GET" && route.request().method() !== "OPTIONS") writes++;
    let data: unknown = [];
    if (path === "/auth/me") data = { id: "fixture-student", role: "STUDENT", fullName: "Fixture" };
    if (path === "/courses") data = [
      { id: "course-a", title: "Empathy Research", status: "PUBLISHED", createdById: "teacher", level: "Foundation" },
      { id: "course-b", title: "Rapid Prototyping", status: "PUBLISHED", createdById: "teacher", level: "Foundation" },
    ];
    await route.fulfill({ json: data });
  });
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto("/learn?topic=empathy");
  await expect(page.getByRole("heading", { name: "One journey. Start anywhere." })).toBeVisible();
  await expect(page.getByRole("status").filter({hasText: "Topic: Empathize"})).toContainText("1 matching courses");
  await expect(page.getByRole("button", {name: /Empathy Research/})).toBeVisible();
  await expect(page.getByRole("button", {name: /Rapid Prototyping/})).toHaveCount(0);
  const map = page.getByRole("region", {name: "One journey. Start anywhere."});
  await expect(map.getByTestId("uii-infinity-compact-journey")).toBeVisible();
  await expect(map.getByTestId("uii-infinity-journey")).toBeHidden();
  await expect(map.getByRole("button", {name: /MODE \/ 01.*Empathize/})).toHaveAttribute("aria-pressed","true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1654, height: 815 });
  await expect(map.getByTestId("uii-infinity-journey")).toHaveCount(0);
  await expect(map.getByTestId("uii-infinity-compact-journey")).toBeVisible();
  await expect(map.getByRole("button", {name: /MODE \//})).toHaveCount(5);
  const desktopCards = await map.getByTestId("learning-mode-cards").getByRole("button").evaluateAll(cards => cards.map(card => card.getBoundingClientRect().top));
  expect(Math.max(...desktopCards) - Math.min(...desktopCards)).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await map.getByRole("button", {name: /MODE \/ 04.*Prototype/}).click();
  await expect(map.getByRole("button", {name: /MODE \/ 04.*Prototype/})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("button", {name: /Rapid Prototyping/})).toBeVisible();
  await expect(page.getByRole("button", {name: /Empathy Research/})).toHaveCount(0);
  await page.getByRole("button", {name: "Browse all courses"}).click();
  await expect(page.getByRole("button", {name: /Empathy Research/})).toBeVisible();
  expect(writes).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
