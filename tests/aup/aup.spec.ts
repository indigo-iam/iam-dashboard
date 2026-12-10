// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import {
  testAdmin,
  testUser,
  enableAdminMode,
  checkClientAuthorization,
  expect,
  TEST_USER,
  UserInfo,
} from "../auth/fixture";
import { Page } from "@playwright/test";
import { dismissToast, navigateToTestUserPage } from "../utils";

async function openEditModal(page: Page) {
  const editBtn = page.getByRole("button", { name: "Edit AUP" });
  await expect(editBtn).toBeEnabled();
  await editBtn.click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  await expect(dialog).toBeVisible();
  const heading = dialog.getByRole("heading");
  await expect(heading).toHaveText("Edit AUP for this organization");
  return dialog;
}

async function loginAndSignAUP(page: Page, user: UserInfo) {
  await page.goto("./");
  await page.waitForURL("/login");
  await page.locator("#username").fill(user.user);
  await page.locator("#password").fill(user.password);
  await page.locator("#login-submit").click();
  await page.waitForURL("/iam/aup/sign");
  await page.locator("#sign-aup-btn").click();
  await checkClientAuthorization(page);
  await page.waitForURL("./users/me");
}

async function createAup(page: Page, validity: string, reminders: string) {
  await page.goto("./aup");

  const createAupBtn = page.getByRole("button", { name: "Create AUP" });
  await expect(createAupBtn).toBeEnabled();
  await createAupBtn.click();
  const dialog = page.getByRole("dialog").filter({
    hasText: "Create the Acceptable Usage Policy for this organization",
  });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Create AUP" })
  ).toBeDisabled();

  const url = dialog.getByLabel("Acceptable Usage Policy URL");
  await expect(url).toHaveAttribute("required");

  await expect(url).toHaveAttribute("type", "url");
  await url.fill("http://example.org");

  const validityInput = dialog.getByLabel("AUP signature validity (in days)");
  await expect(validityInput).toHaveAttribute("required");
  await expect(validityInput).toHaveAttribute("type", "number");
  await expect(validityInput).toHaveAttribute("min", "0");
  await expect(validityInput).toHaveValue("0");

  await validityInput.fill(validity);

  const reminder = dialog.getByLabel("AUP reminders (in days)");
  if (validity === "0") {
    await expect(reminder).toBeHidden();
  } else {
    await expect(reminder).toBeVisible();
    await reminder.fill(reminders);
  }

  const createBtn = dialog.getByRole("button", { name: "Create AUP" });
  await expect(createBtn).toBeEnabled();
  await createBtn.click();
  await expect(dialog).toBeHidden();
  await dismissToast(page, "AUP created", "success");
}

async function deleteAup(page: Page) {
  await page.goto("./aup");
  const deleteBtn = page.getByRole("button", { name: "Delete AUP" });
  await expect(deleteBtn).toBeVisible();
  await expect(deleteBtn).toBeEnabled();
  await deleteBtn.click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  const heading = dialog.getByRole("heading").first();
  await expect(heading).toHaveText(
    "Delete the Acceptable Usage Policy for this organization?"
  );
  const confirmBtn = dialog.getByRole("button", { name: "Delete" });
  await expect(confirmBtn).toBeVisible();
  await expect(confirmBtn).toBeEnabled();
  await confirmBtn.click();
  await dismissToast(page, "AUP deleted", "success");
  await expect(
    page.getByRole("heading", {
      name: "Create an Acceptable Usage Policy",
    })
  ).toBeVisible();
}

async function editAupValidity(
  page: Page,
  validity: string,
  reminders: string
) {
  await page.goto("./aup");
  await page.getByRole("button", { name: "Edit AUP" }).click();
  const dialog = page
    .getByRole("dialog")
    .filter({ hasText: "Edit AUP for this organization" });
  await dialog.getByLabel("AUP signature validity (in days)").fill(validity);
  await dialog.getByLabel("AUP reminders (in days)").fill(reminders);
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await dismissToast(page, "AUP updated", "success");
}

testUser("user cannot see AUP page", async ({ signedUpPage }) => {
  const page = signedUpPage;
  await page.goto("./aup");
  await page.waitForURL("./users/me");
});

testAdmin(
  "admin cannot see AUP page in user mode",
  async ({ signedUpPage }) => {
    const page = signedUpPage;
    await page.goto("./aup");
    await page.waitForURL("./users/me");
  }
);

testAdmin.describe("admin can create/edit/delete the AUP", () => {
  testAdmin.afterEach("delete AUP", async ({ signedUpPage }) => {
    await deleteAup(signedUpPage);
  });

  testAdmin(
    "admin can create and edit a non-expiring AUP",
    async ({ signedUpPage }) => {
      const page = signedUpPage;

      await testAdmin.step("enable admin mode", async () => {
        await enableAdminMode(page);
      });

      await page.goto("./aup");
      const heading = page.getByRole("heading", {
        name: "Acceptable Usage Policy",
        exact: true,
      });
      await expect(heading).toBeVisible();

      await testAdmin.step("AUP is initially not defined", async () => {
        await expect(
          page.getByRole("heading", {
            name: "Create an Acceptable Usage Policy",
          })
        ).toBeVisible();
      });

      await testAdmin.step("create AUP", async () => {
        await createAup(page, "0", "0");
      });

      await testAdmin.step("AUP is has been edited today", async () => {
        await page.goto("./aup");
        const url = page
          .getByLabel("Acceptable Usage Policy URL")
          .filter({ visible: true });
        await expect(url).toHaveValue("http://example.org");
        const created = page.getByLabel("Created");
        await expect(created).toHaveValue("today");
        const lastUpdate = page.getByLabel("Last updated");
        await expect(lastUpdate).toHaveValue("today");
        const validity = page
          .getByLabel("Signature Validity (in days)")
          .filter({ visible: true });
        await expect(validity).toHaveValue("0");
        const reminders = page.getByLabel("AUP Reminders (in days)");
        await expect(reminders).toBeEmpty();
      });

      await testAdmin.step("edit AUP URL", async () => {
        const dialog = await openEditModal(page);
        const url = dialog.getByLabel("Acceptable Usage Policy URL");
        await expect(url).toHaveValue("http://example.org");
        await url.fill("http://aup.example.org");
        const confirmBtn = dialog.getByRole("button", { name: "Confirm" });
        await expect(confirmBtn).toBeEnabled();
        await confirmBtn.click();
        await dismissToast(page, "AUP updated", "success");
        const url2 = page
          .getByLabel("Acceptable Usage Policy URL")
          .filter({ visible: true });
        await expect(url2).toHaveValue("http://aup.example.org");
      });

      await testAdmin.step("edit AUP expiration days", async () => {
        const dialog = await openEditModal(page);
        const days = dialog
          .getByLabel("AUP signature validity (in days)")
          .filter({ visible: true });
        await expect(days).toHaveValue("0");
        const reminders = dialog.getByLabel("AUP reminders (in days)");
        await expect(reminders).toBeHidden();
        await days.fill("365");
        await expect(reminders).toBeVisible();
        await reminders.fill("30,15,1");
        const confirmBtn = dialog.getByRole("button", { name: "Confirm" });
        await expect(confirmBtn).toBeEnabled();
        await confirmBtn.click();
        await dismissToast(page, "AUP updated", "success");
        const validity = page
          .getByLabel("Signature Validity (in days")
          .filter({ visible: true });
        await expect(validity).toHaveValue("365");
      });

      await testAdmin.step("edit AUP reminder in days", async () => {
        const dialog = await openEditModal(page);
        const days = dialog.getByLabel("AUP signature validity (in days)");
        await expect(days).toHaveValue("365");
        const reminders = dialog.getByLabel("AUP reminders (in days)");
        await expect(reminders).toBeVisible();
        await reminders.fill("30,15,1");
        const confirmBtn = dialog.getByRole("button", { name: "Confirm" });
        await expect(confirmBtn).toBeEnabled();
        await confirmBtn.click();
        await dismissToast(page, "AUP updated", "success");
      });

      const valuesAndErrors = [
        ["AUP reminder is too large", "2048", "Cannot update AUP"],
        ["AUP reminder is negative", "-42", "Cannot update AUP"],
        [
          "AUP reminder is not a list of integers",
          "42,foo",
          "Cannot update AUP",
        ],
      ];

      for (const [description, value, error] of valuesAndErrors) {
        await testAdmin.step(description, async () => {
          const dialog = await openEditModal(page);
          const reminders = dialog.getByLabel("AUP reminders (in days)");
          await expect(reminders).toHaveValue("30,15,1");
          await reminders.fill(value);
          const confirmBtn = dialog.getByRole("button", { name: "Confirm" });
          await expect(confirmBtn).toBeEnabled();
          await confirmBtn.click();
          await dismissToast(page, error, "error");
        });
      }
    }
  );
});

testAdmin.describe("AUP signature and signature request", () => {
  testAdmin.afterEach("delete AUP", async ({ signedUpPage }) => {
    await deleteAup(signedUpPage);
  });

  testAdmin(
    "admin can request an AUP signature to the user",
    async ({ signedUpPage, browser }) => {
      const adminPage = signedUpPage;

      await testAdmin.step(
        "admin creates an AUP valid for one year",
        async () => {
          await enableAdminMode(adminPage);
          await createAup(adminPage, "365", "30,15,1");
        }
      );

      await testAdmin.step("user signs the AUP at login", async () => {
        const userContext = await browser.newContext({
          ignoreHTTPSErrors: true,
        });
        const userPage = await userContext.newPage();
        await loginAndSignAUP(userPage, TEST_USER);
        await userContext.close();
      });

      await testAdmin.step("admin opens the user page", async () => {
        await navigateToTestUserPage(adminPage, "Test User");
      });

      await testAdmin.step("admin requests the AUP signature", async () => {
        await expect(
          adminPage.getByRole("button", { name: "Request AUP Signature" })
        ).toBeVisible();
        // "Re-sign AUP" is only offered to the user itself
        await expect(
          adminPage.getByRole("button", { name: "Re-sign AUP" })
        ).toBeHidden();

        await adminPage
          .getByRole("button", { name: "Request AUP Signature" })
          .click();
        const dialog = adminPage.getByRole("dialog").filter({ visible: true });
        await expect(dialog.getByRole("heading").first()).toHaveText(
          "Request AUP signature"
        );
        await expect(dialog).toContainText(
          "Are you sure you want to ask the user Test User to sign the AUP?"
        );
        await dialog.getByRole("button", { name: "Confirm" }).click();
        await dismissToast(adminPage, "Request AUP Signature sent", "success");
      });

      await testAdmin.step(
        "the user is asked to sign the AUP again at the next login",
        async () => {
          const userContext = await browser.newContext({
            ignoreHTTPSErrors: true,
          });
          const userPage = await userContext.newPage();
          await loginAndSignAUP(userPage, TEST_USER);
          await userContext.close();
        }
      );
    }
  );

  testAdmin(
    "re-signing the AUP updates the expiration date in place",
    async ({ signedUpPage, browser }) => {
      const adminPage = signedUpPage;
      let userPage: Page;

      await testAdmin.step(
        "admin creates an AUP valid for one year",
        async () => {
          await enableAdminMode(adminPage);
          await createAup(adminPage, "365", "30,15,1");
        }
      );

      await testAdmin.step("user signs the AUP at login", async () => {
        const userContext = await browser.newContext({
          ignoreHTTPSErrors: true,
        });
        userPage = await userContext.newPage();
        await loginAndSignAUP(userPage, TEST_USER);
      });

      await testAdmin.step(
        "expiration reflects the one-year validity",
        async () => {
          await expect(userPage.getByLabel("Expiration")).toHaveValue(
            /^Expires on /
          );
        }
      );

      await testAdmin.step(
        "admin shortens the validity to two days",
        async () => {
          await editAupValidity(adminPage, "2", "1");
        }
      );

      await testAdmin.step(
        "user re-signs the AUP without reloading",
        async () => {
          const expiration = userPage.getByLabel("Expiration");
          const before = await expiration.inputValue();

          await userPage.getByRole("button", { name: "Re-sign AUP" }).click();
          const dialog = userPage.getByRole("dialog").filter({ visible: true });
          await expect(dialog.getByRole("heading").first()).toHaveText(
            "Re-sign Acceptable Usage Policy"
          );
          await dialog.getByRole("button", { name: "Confirm" }).click();
          await dismissToast(userPage, "AUP signed", "success");

          await expect(expiration).not.toHaveValue(before);
          await expect(expiration).toHaveValue("Expires in 2 days");

          // the value shown in place is the true one
          await userPage.reload();
          await expect(userPage.getByLabel("Expiration")).toHaveValue(
            "Expires in 2 days"
          );
        }
      );
    }
  );
});
