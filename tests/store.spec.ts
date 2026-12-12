import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("products are on the first screen and the order form opens on the same page", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.locator("article.piece")).toHaveCount(3);
  const first = page.getByRole("button", {
    name: "Order now: Round tray-top coffee table",
  });
  await expect(page.locator("article.piece").first()).toBeInViewport();
  await expect(page.getByText("Size").first()).toBeVisible();
  await page
    .getByRole("button", {
      name: "Show photo 2 of Round tray-top coffee table",
    })
    .click();
  await first.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "One more" }).click();
  await page.getByLabel("City", { exact: true }).selectOption("karachi");
  await expect(page.getByText("Rs 64,250", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Orders opening soon" }),
  ).toBeDisabled();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `preview-${info.project.name}.png`,
    fullPage: true,
  });
});

test("live-mode order validates and shows receipt with WhatsApp", async ({
  page,
}) => {
  await page.route("**/api/catalog", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({
      json: {
        ...data,
        demo: false,
        ordersOpen: true,
        whatsapp: "923001234567",
      },
    });
  });
  let submitted: any;
  await page.route("**/api/orders", async (route) => {
    submitted = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      json: {
        id: "LH-TEST1234",
        total: 32250,
        delivery: 250,
        whatsapp: "https://wa.me/923001234567?text=Order%20LH-TEST1234",
      },
    });
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Order now: Round tray-top coffee table" })
    .click();
  await page
    .getByRole("button", { name: "Place order · cash on delivery" })
    .click();
  await expect(page.getByText("Enter your full name.")).toBeVisible();
  await page.getByLabel("Full name", { exact: true }).fill("Test Buyer");
  await page.getByLabel("Mobile / WhatsApp number").fill("0300 1234567");
  await page.getByLabel("City", { exact: true }).selectOption("karachi");
  await page.getByLabel("House, street and area").fill("House 1, Test Street");
  await page
    .getByRole("button", { name: "Place order · cash on delivery" })
    .click();
  await expect(page.getByText("LH-TEST1234", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Message Lakkar on WhatsApp" }),
  ).toHaveAttribute("href", /wa.me/);
  expect(submitted.items).toEqual([{ id: "coffee-table", quantity: 1 }]);
  expect(submitted.customer.city).toBe("Karachi");
  expect(submitted.customer.phone).toBe("03001234567");
  expect(submitted.expectedTotal).toBe(32250);
});

test("network failures offer a retry", async ({ page }) => {
  await page.route("**/api/catalog", (r) =>
    r.fulfill({ status: 503, json: { error: "Unavailable" } }),
  );
  await page.goto("/");
  await expect(
    page.getByText("The pieces could not load. Please try again."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("a price change refreshes the total and keeps the entered details", async ({
  page,
}) => {
  const originalCatalog = await (await page.request.get("/api/catalog")).json();
  let price = 32000,
    attempt = 0;
  await page.route("**/api/catalog", async (route) => {
    const c = structuredClone(originalCatalog);
    c.products[0].price = price;
    await route.fulfill({
      json: { ...c, demo: false, ordersOpen: true, whatsapp: "923001234567" },
    });
  });
  await page.route("**/api/orders", async (route) => {
    attempt++;
    const payload = route.request().postDataJSON();
    if (attempt === 1) {
      price = 35000;
      await route.fulfill({
        status: 409,
        json: { error: "Prices changed. Review your order before placing it." },
      });
    } else {
      expect(payload.expectedTotal).toBe(35250);
      await route.fulfill({
        status: 201,
        json: { id: "LH-UPDATED", total: 35250, whatsapp: null },
      });
    }
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Order now: Round tray-top coffee table" })
    .click();
  await page.getByLabel("Full name", { exact: true }).fill("Test Buyer");
  await page.getByLabel("Mobile / WhatsApp number").fill("03001234567");
  await page.getByLabel("City", { exact: true }).selectOption("karachi");
  await page.getByLabel("House, street and area").fill("House 1, Test Street");
  await page
    .getByRole("button", { name: "Place order · cash on delivery" })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Prices changed" }),
  ).toBeVisible();
  await expect(page.getByText("Rs 35,250", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue(
    "Test Buyer",
  );
  await page
    .getByRole("button", { name: "Place order · cash on delivery" })
    .click();
  await expect(page.getByText("LH-UPDATED", { exact: true })).toBeVisible();
});
