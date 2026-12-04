// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { test, login, TEST_USER, expect, logout } from "../../auth/fixture";
import { changeTabPanel } from "../../utils";

test.afterEach(async ({ page }) => {
  await logout(page);
});

test("user cannot link oidc account", async ({ page }) => {
  await test.step("login", async () => {
    await login(page, TEST_USER);
    await changeTabPanel(page, "LINKED ACCOUNTS");
  });

  const panelHeading = page.getByRole("heading", {
    name: "OpenID Connect/OAuth2",
  });
  await expect(panelHeading).toBeVisible();
  const oidc = panelHeading.locator("../..");
  await expect(oidc).toBeVisible();

  await test.step("link account button is hidden", async () => {
    const button = oidc.getByRole("button", { name: "Link account" });
    await expect(button).toBeHidden();
  });
});
