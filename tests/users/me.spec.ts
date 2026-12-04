// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { Page } from "@playwright/test";
import {
  expect,
  test,
  TEST_USER,
  ADMIN_USER,
  login,
  logout,
  enableAdminMode,
  disableAdminMode,
  UserInfo,
} from "../auth/fixture";
import { dismissToast } from "../utils";

async function dismissAnyToast(page: Page) {
  const toast = page.getByTestId("toast");
  if (await toast.isVisible()) {
    await toast.getByTitle("Close").click();
    await expect(toast).toBeHidden();
  }
}

async function saveProfile(page: Page): Promise<boolean> {
  await page.getByRole("button", { name: "Save changes" }).click();
  const toast = page.getByTestId("toast");
  await expect(toast).toBeVisible({ timeout: 10_000 });
  const success = (await toast.getAttribute("data-toast-type")) === "success";
  await toast.getByTitle("Close").click();
  await expect(toast).toBeHidden();
  return success;
}

function teardown(user: UserInfo) {
  return async ({ page }: { page: Page }) => {
    await test.step("reset user info", async () => {
      // a failed save (e.g. the known IAM bug on admin /scim/Me PATCHes)
      // leaves an error toast behind
      await dismissAnyToast(page);
      const saveButton = page.getByRole("button", { name: "Save changes" });
      await expect(saveButton).toBeEnabled();
      const firstName = page.getByLabel("First Name");
      const lastName = page.getByLabel("Last Name");
      const email = page.getByLabel("Email");
      await firstName.fill(user.firstName);
      await lastName.fill(user.lastName);
      // the email is only editable (and only sent) in admin mode
      if (await email.isEnabled()) {
        await email.fill(user.email);
      }
      const saved = await saveProfile(page);
      if (!saved && (await page.getByTestId("admin-mode-label").isVisible())) {
        // Known INDIGO IAM bug: an admin in admin mode cannot PATCH its own
        // SCIM profile. Retry the reset in user mode, where the email field
        // is disabled and therefore not sent.
        await disableAdminMode(page);
        await expect(saveButton).toBeEnabled();
        await firstName.fill(user.firstName);
        await lastName.fill(user.lastName);
        await page.getByRole("button", { name: "Save changes" }).click();
        await dismissToast(page, "Edits saved", "success");
      }
      await expect(firstName).toHaveValue(user.firstName);
      await expect(lastName).toHaveValue(user.lastName);
      await expect(email).toHaveValue(user.email);
    });
    await test.step("signout", async () => {
      await logout(page);
    });
  };
}

for (const user of [TEST_USER, ADMIN_USER]) {
  test.describe(`${user.user} can edit its own profile`, () => {
    test.afterEach("tear down", teardown(user));

    test("edit profile", async ({ page }) => {
      const saveButton = page.getByRole("button", { name: "Save changes" });

      await test.step("login", async () => {
        await login(page, user);
        const saveButton = page.getByRole("button", { name: "Save changes" });
        await expect(saveButton).toBeEnabled();
      });

      await test.step(`${user.user} cannot edit 'Email' in user mode`, async () => {
        const email = page.getByLabel("Email");
        await expect(email).toHaveAttribute("type", "email");
        await expect(email).toHaveValue(user.email);
        await expect(email).toBeDisabled();
      });

      await test.step(`${user.user} can edit 'First Name' with a valid name`, async () => {
        await expect(saveButton).toBeEnabled();
        const firstName = page.getByLabel("First Name");
        await expect(firstName).toHaveAttribute("required");
        await expect(firstName).toHaveValue(user.firstName);
        await firstName.fill("Albert");
        await saveButton.click();
        await dismissToast(page, "Edits saved", "success");
        await expect(firstName).toHaveValue("Albert");
      });

      await test.step(`${user.user} cannot edit 'First Name' with empty string`, async () => {
        await expect(saveButton).toBeEnabled();
        const firstName = page.getByLabel("First Name");
        await firstName.fill("");
        await saveButton.click();
        await expect(firstName).toHaveValue("");
        await page.goto("./users/me");
        await expect(saveButton).toBeEnabled();
        await expect(firstName).toHaveValue("Albert");
      });

      await test.step(`${user.user} can edit 'Last Name' with a valid name`, async () => {
        await expect(saveButton).toBeEnabled();
        const lastName = page.getByLabel("Last Name");
        await expect(lastName).toHaveAttribute("required");
        await expect(lastName).toHaveValue(user.lastName);
        await lastName.clear();
        await lastName.fill("Einstein");
        await saveButton.click();
        await dismissToast(page, "Edits saved", "success");
        await expect(lastName).toHaveValue("Einstein");
      });

      await test.step(`${user.user} cannot edit 'Last Name' with empty string`, async () => {
        await expect(saveButton).toBeEnabled();
        const lastName = page.getByLabel("Last Name");
        await lastName.fill("");
        await saveButton.click();
        await page.goto("./users/me");
        await expect(saveButton).toBeEnabled();
        await expect(lastName).toHaveValue("Einstein");
      });

      await test.step(`${user.user} can reset profile form`, async () => {
        await expect(saveButton).toBeEnabled();
        const firstName = page.getByLabel("First Name");
        const lastName = page.getByLabel("Last Name");
        const email = page.getByLabel("Email");
        await firstName.fill("Enrico");
        await lastName.fill("Fermi");
        const reset = page.getByRole("button", { name: "Reset" });
        await expect(reset).toBeEnabled();
        await reset.click();
        await expect(firstName).toHaveValue("Albert");
        await expect(lastName).toHaveValue("Einstein");
        await expect(email).toHaveValue(user.email);
      });
    });
  });
}

test.describe("admin can edit its own email in admin mode", () => {
  test.afterEach("tear down", teardown(ADMIN_USER));

  test.fail(
    "edit email — known INDIGO IAM bug (an admin cannot PATCH its own SCIM profile); remove this annotation once the next INDIGO IAM release is out",
    async ({ page }) => {
      await test.step("login", async () => {
        await login(page, ADMIN_USER);
      });

      await test.step("enable admin mode", async () => {
        await enableAdminMode(page);
      });

      const saveButton = page.getByRole("button", { name: "Save changes" });
      const email = page.getByLabel("Email");

      await test.step("email field is enabled in admin mode", async () => {
        await expect(saveButton).toBeEnabled();
        await expect(email).toBeEnabled();
        await expect(email).toHaveValue(ADMIN_USER.email);
      });

      await test.step("admin edits its own email", async () => {
        await email.fill("albert.einstein@science.org");
        await saveButton.click();
        await dismissToast(page, "Edits saved", "success");
        await expect(email).toHaveValue("albert.einstein@science.org");
      });

      await test.step("admin cannot edit 'Email' with an empty string", async () => {
        await expect(saveButton).toBeEnabled();
        const email = page.getByLabel("Email");
        await email.fill("");
        await saveButton.click();
        await page.goto("./users/me");
        await expect(saveButton).toBeEnabled();
        await expect(email).toHaveValue("albert.einstein@science.org");
      });

      await test.step("admin cannot edit 'Email' with an invalid email", async () => {
        await expect(saveButton).toBeEnabled();
        const email = page.getByLabel("Email");
        await email.fill("albert.einstein#science.org");
        await saveButton.click();
        await page.goto("./users/me");
        await expect(saveButton).toBeEnabled();
        await expect(email).toHaveValue("albert.einstein@science.org");
      });
    }
  );
});
