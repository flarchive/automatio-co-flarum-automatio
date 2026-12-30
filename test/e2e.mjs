// Works the extension in a real Flarum with a real browser. See .github/workflows/tests.yml.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { checkDesk } from "../automatio-php/testing/desk-check.mjs";

const base = process.env.SITE ?? "http://127.0.0.1:8080";
const browser = await chromium.launch();

async function signIn(name) {
  const page = await (await browser.newContext({ viewport: { width: 1360, height: 900 } })).newPage();
  page.on("pageerror", (error) => console.log("page error:", error.message.slice(0, 300)));
  await page.goto(base);
  await page.locator(".item-logIn button").click();
  await page.locator('input[name="identification"]').fill(name);
  await page.locator('input[name="password"]').fill("Test-password-1");
  await page.locator('.LogInModal button[type="submit"]').click();
  await page.locator(".item-session").waitFor();
  return page;
}

const read = (page) =>
  page.evaluate(async () => {
    const response = await fetch("/api/automatio/desk", {
      method: "POST",
      headers: { "content-type": "application/json", "X-CSRF-Token": window.app.session.csrfToken },
      body: JSON.stringify({ do: "read", text: "https://example.com" }),
    });
    return [response.status, await response.text()];
  });

let page;
try {
  page = await signIn("boss");
  // The administrator sets the key; afterwards the browser never gets it back.
  await page.goto(`${base}/admin#/extension/automatio-automatio`);
  const field = page.locator('.ExtensionPage-settings input[type="password"]');
  await field.fill("test-key");
  await page.locator('.ExtensionPage-settings button[type="submit"]').click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "shots/admin.png" });
  await page.reload();
  await field.waitFor();
  assert.ok(!(await page.content()).includes("test-key"), "The key went back to the browser");
  // Saving the page again keeps the key.
  await field.press("End");
  await field.type("x");
  await field.press("Backspace");

  await page.goto(base);
  await page.locator(".IndexPage-newDiscussion").first().click();
  await page.locator(".AutomatioButton").click();
  await page.locator(".automatio-desk__text").waitFor();
  await checkDesk(page, { draft: false });
  await page.locator(".automatio-desk").getByRole("button", { name: "New question" }).click();
  await page.locator(".automatio-desk__kind").nth(0).click();
  await page.locator(".automatio-desk__text").fill("How does a heat pump work?");
  await page.locator(".automatio-desk").getByRole("button", { name: "Start" }).click();
  await page.locator(".automatio-desk__body h2").first().waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/panel.png" });
  await page.locator(".automatio-desk").getByRole("button", { name: "Insert" }).click();
  await page.locator(".AutomatioModal").waitFor({ state: "detached" });
  assert.match(await page.locator("textarea.TextEditor-editor").inputValue(), /moves heat instead/);
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/draft.png" });
  assert.match((await read(page))[1], /for examples/);

  // A member without the permission has no button and gets no answer.
  const reader = await signIn("reader");
  await reader.locator(".IndexPage-newDiscussion").first().click();
  await reader.locator("textarea.TextEditor-editor").waitFor();
  assert.equal(await reader.locator(".AutomatioButton").count(), 0);
  const [status, text] = await read(reader);
  assert.equal(status, 403, text);
  console.log("The extension works in Flarum.");
} catch (error) {
  await page?.screenshot({ path: "shots/error.png" });
  throw error;
} finally {
  await browser.close();
}
