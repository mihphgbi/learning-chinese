import { expect, test } from "@playwright/test";
import { adminTestPassword, adminTestSetupToken, adminTestUsername, backendUrl } from "../playwright.config";

test("creates a username-only account with the setup token", async ({ request }) => {
  const url = `${backendUrl}/api/admin/accounts`;
  const data = { username: adminTestUsername, password: adminTestPassword };
  const headers = { "X-Admin-Setup-Token": adminTestSetupToken };

  expect((await request.post(url, { data })).status()).toBe(401);
  expect((await request.post(url, { headers: { "X-Admin-Setup-Token": "wrong-token" }, data })).status()).toBe(401);
  expect((await request.post(url, { headers, data: { ...data, username: "admin@example.test" } })).status()).toBe(400);
  const invalidPassword = await request.post(url, { headers, data: { ...data, password: "short" } });
  expect(invalidPassword.status()).toBe(400);
  expect(await invalidPassword.text()).not.toContain("short");

  const created = await request.post(url, { headers, data });
  expect(created.status()).toBe(201);
  expect(await created.json()).toEqual({ id: expect.any(String), username: adminTestUsername, displayName: "Quản trị viên" });
  expect((await request.post(url, { headers, data })).status()).toBe(409);
});
