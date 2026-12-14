// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { test as baseTest, expect, Page } from "@playwright/test";
export { expect, test } from "@playwright/test";

export type UserInfo = {
  user: string;
  password: string;
  firstName: string;
  lastName: string;
  email: string;
};

export const ADMIN_USER: UserInfo = {
  user: "admin",
  password: "password",
  firstName: "Admin",
  lastName: "User",
  email: "1_admin@iam.test",
};

export const TEST_USER: UserInfo = {
  user: "test",
  password: "password",
  firstName: "Test",
  lastName: "User",
  email: "test@iam.test",
};

async function openUserMenu(page: Page) {
  const userMenuButton = page.getByLabel("Open user menu");
  await expect(userMenuButton).toBeVisible();
  await expect(userMenuButton).toBeEnabled();
  await userMenuButton.click();
  const userMenu = page.getByLabel("User menu", { exact: true });
  await expect(userMenu).toBeVisible();
  await expect(userMenu).toBeInViewport();
  return userMenu;
}

export async function login(page: Page, userInfo: UserInfo) {
  const { user, password, firstName, lastName, email } = userInfo;
  await page.goto("./");
  await page.waitForURL("/login");
  await page.locator("#username").fill(user);
  await page.locator("#password").fill(password);
  await page.locator("#login-submit").click();
  await checkClientAuthorization(page);
  await page.waitForURL("./users/me");
  await expect(page.getByLabel("First Name")).toHaveValue(firstName);
  await expect(page.getByLabel("Last Name")).toHaveValue(lastName);
  await expect(page.getByLabel("Email")).toHaveValue(email);
  // Wait for hydration to complete
  await expect(page.getByLabel("Open user menu")).toBeEnabled();
}

export async function logout(page: Page) {
  const userMenu = await openUserMenu(page);
  const signOutButton = userMenu.getByRole("button", { name: "Sign out" });
  await expect(signOutButton).toBeVisible();
  await expect(signOutButton).toBeEnabled();
  await signOutButton.click();
  // without dot = https://iam.test.example/login, with dot= /dev/login
  await page.waitForURL("/login");
}

export type TestOptions = {
  signedUpPage: Page;
  user: UserInfo;
};

export const testAdmin = baseTest.extend<TestOptions>({
  signedUpPage: async ({ page }, use) => {
    await login(page, ADMIN_USER);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
    await logout(page);
  },
});

export const testUser = baseTest.extend<{ signedUpPage: Page }>({
  signedUpPage: async ({ page }, use) => {
    await login(page, TEST_USER);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
    await logout(page);
  },
});

export const testWithClientCerts = baseTest.extend({
  page: async ({ browser }, use) => {
    const context = await browser.newContext({
      ignoreHTTPSErrors: true,
      clientCertificates: [
        {
          origin: "https://iam.test.example",
          certPath: "./assets/trust/test0.cert.pem",
          keyPath: "./assets/trust/test0.key.pem",
        },
      ],
    });
    const certPage = await context.newPage();
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(certPage);
    await context.close();
  },
});

export async function checkClientAuthorization(page: Page) {
  const title = "Approval Required for The INDIGO IAM dashboard";
  await expect(page.getByText(title)).toBeVisible();
  await page.getByLabel("prompt me again next time").check();
  const authorizeButton = page.getByRole("button", { name: "Authorize" });
  await authorizeButton.click();
}

async function setMode(page: Page, mode: "Admin mode" | "User mode") {
  const userMenu = await openUserMenu(page);
  const modeButton = userMenu.getByRole("button", { name: mode });
  await expect(modeButton).toBeEnabled();
  await modeButton.click();
  await expect(page.locator("#loading")).toBeVisible();
  await expect(page.locator("#loading")).toBeHidden();
  await expect(userMenu).toBeHidden();
}

export async function enableAdminMode(page: Page) {
  await setMode(page, "Admin mode");
  const banner = page.getByText(
    "WARNING: Admin Mode enabled. This allows to perform destructive operations."
  );

  const count = await banner.count();
  expect(count).toBeGreaterThanOrEqual(1);
  expect(count).toBeLessThanOrEqual(2);
  await expect(banner.first()).toBeVisible();
}

export async function disableAdminMode(page: Page) {
  await setMode(page, "User mode");
  await expect(page.getByTestId("admin-mode-label")).toBeHidden();
}
