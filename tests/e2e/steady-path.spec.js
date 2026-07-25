import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function enterPilot(page) {
  await page.goto("/");
  await page.getByRole("button", { name: /continue to private pilot/i }).click();
  await expect(page).toHaveURL(/\/home$/);
}

test("prevention plan can be generated, saved, reopened, and activated", async ({
  page,
}) => {
  const cloudPlans = [];
  await page.route("**/api/plans**", async (route) => {
    const request = route.request();
    if (request.method() === "GET") {
      await route.fulfill({ json: { plans: cloudPlans } });
      return;
    }
    if (request.method() === "POST") {
      const { plan } = request.postDataJSON();
      cloudPlans.unshift(plan);
      await route.fulfill({ json: { plan } });
      return;
    }
    await route.fulfill({ json: { deleted: true } });
  });
  await page.route("**/api/session-summary", (route) =>
    route.fulfill({ json: { accepted: true } }),
  );

  await enterPilot(page);
  await page.getByRole("link", { name: /make a steady plan/i }).first().click();
  await page.getByRole("button", { name: /social pressure/i }).click();
  await page.getByRole("button", { name: /at home/i }).click();
  await page.getByRole("button", { name: /review my choices/i }).click();
  await page.getByRole("button", { name: /generate my plan/i }).click();
  await expect(page.getByRole("heading", { name: /build your steady path/i })).toBeVisible();
  await page.getByRole("button", { name: /save this plan/i }).click();
  await expect(page.getByRole("button", { name: /saved to my plans/i })).toBeVisible();

  await page.getByRole("link", { name: "My plans" }).click();
  await page.getByRole("link", { name: /activate plan/i }).click();
  await page.getByRole("button", { name: /none of these/i }).click();
  await expect(page.getByText(/plan activated/i)).toBeVisible();
  await expect(page.getByText(/three steps/i).first()).toBeVisible();
});

test("emergency and caregiver personal-safety routes bypass AI", async ({
  page,
}) => {
  await page.goto("/emergency");
  await expect(page.getByRole("heading", { name: /call 112 now/i })).toBeVisible();
  await expect(page.getByText(/fixed safety route · no ai/i)).toBeVisible();

  await enterPilot(page);
  await page.getByRole("link", { name: /caregiver path/i }).click();
  await page.getByRole("button", { name: /they are asking for help/i }).click();
  await page.getByRole("button", { name: /i do not feel safe/i }).click();
  await expect(page).toHaveURL(/caregiver-safety/);
  await expect(page.getByRole("heading", { name: /create distance/i })).toBeVisible();
});

test("keyboard path, focus, zoom, reduced motion, and axe pass", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterPilot(page);
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .disableRules(["color-contrast"])
    .analyze();
  expect(accessibility.violations).toEqual([]);

  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("microphone unavailable and location denied stay honest", async ({
  context,
  page,
}) => {
  await context.grantPermissions([]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });
  });
  await enterPilot(page);
  await page.goto("/plan/review");
  await page.getByRole("button", { name: /hold a thought/i }).click();
  await expect(page.getByText(/cannot record audio/i)).toBeVisible();

  await page.goto("/emergency");
  await page.getByRole("button", { name: /add my location/i }).click();
  await expect(page.getByText(/location was not shared/i)).toBeVisible();
});
