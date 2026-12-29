import { expect, test } from "@playwright/test";
import { admin, signInStaff } from "./db";
import { newFilmmaker, signInExisting } from "./fixtures";

test.describe.configure({ timeout: 120_000 });

test("a filmmaker connects IMDb and staff verify it", async ({ page, browser }) => {
  const fm = await newFilmmaker("imdb");
  const { data: acct } = await admin.from("filmmaker_accounts").select("slug").eq("id", fm.accountId).single();
  const id = `nm9${Math.floor(Math.random() * 1e9).toString().padStart(9, "0")}`;
  await signInExisting(page, fm.email, "/settings/profile");

  await page.getByLabel("IMDb page").fill("https://www.imdb.com/title/tt0000001");
  await page.getByRole("button", { name: "Save IMDb" }).click();
  await expect(page.getByText("Use the link to your own IMDb page")).toBeVisible();

  await page.getByLabel("IMDb page").fill(`imdb.com/name/${id}`);
  await page.getByRole("button", { name: "Save IMDb" }).click();
  await expect(page.getByText("We're checking that it's you.")).toBeVisible();

  await page.goto(`/c/${acct!.slug}`);
  const button = page.getByRole("link", { name: /^IMDb/ });
  await expect(button).toContainText("Not verified");
  await expect(button).toHaveAttribute("href", `https://www.imdb.com/name/${id}/`);

  const staff = await browser.newPage();
  await signInStaff(staff, "/staff/imdb");
  const row = staff.getByTestId("imdb-item").filter({ hasText: id });
  await row.getByRole("button", { name: "Verify" }).click();
  await expect(row.getByText("✓ Verified")).toBeVisible({ timeout: 45_000 });
  await staff.close();

  await page.reload();
  await expect(button).toContainText("✓ Verified");
  await admin.from("imdb_links").delete().eq("user_id", fm.userId);
});
