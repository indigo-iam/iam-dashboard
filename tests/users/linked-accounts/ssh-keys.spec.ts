// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { Locator, Page } from "@playwright/test";
import {
  test,
  testAdmin,
  enableAdminMode,
  expect,
  TEST_USER,
  ADMIN_USER,
  login,
  logout,
} from "../../auth/fixture";
import {
  changeTabPanel,
  dismissToast,
  navigateToTestUserPage,
  randomString,
} from "../../utils";

type SSHKeyFixture = {
  label: string;
  value: string;
};

const DUMMY_SSH_KEY_VALUES = [
  "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIEFT233eoqwyOXCZl6vnkaUscxUN3NIjsmSJTDQP3rVv test0@iam.test.example",
  "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMsib574nvOgJi52IvdqeJlw4Jlq+5OL7MkvPJ/p/MEu test1@iam.test.example",
];

function makeDummySSHKeys(suffix: string): SSHKeyFixture[] {
  return DUMMY_SSH_KEY_VALUES.map((value, i) => ({
    label: `test-ssh-key-${i}-${suffix}`,
    value,
  }));
}

function getSSHKeysPanel(page: Page): Locator {
  const heading = page.getByRole("heading", { name: "SSH Keys", exact: true });
  return heading.locator("../..");
}

function getSSHKeyRow(page: Page, label: string): Locator {
  return page.getByRole("listitem").filter({ hasText: label });
}

async function expectAddSSHKeyButton(
  page: Page,
  opts: { first?: boolean; isMe: boolean }
) {
  const panel = getSSHKeysPanel(page);
  await expect(panel).toBeVisible();
  if (opts.first) {
    await expect(
      panel.getByText(
        `Link a public SSH key to ${opts.isMe ? "your" : "the user"} account.`
      )
    ).toBeVisible();
  }
  const addButton = panel.getByRole("button", { name: "Add SSH Key" });
  await expect(addButton).toHaveCount(1);
  await expect(addButton).toBeVisible();
  await expect(addButton).toBeEnabled();
}

async function addSSHKey(page: Page, key: SSHKeyFixture) {
  const panel = getSSHKeysPanel(page);
  const addButton = panel.getByRole("button", { name: "Add SSH Key" });
  await expect(addButton).toBeVisible();
  await expect(addButton).toBeEnabled();
  await addButton.click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("Add SSH Key");
  await dialog.getByLabel("Label").fill(key.label);
  await dialog.getByLabel("SSH Key").fill(key.value);
  await dialog.getByRole("button", { name: "Add SSH Key" }).click();
  await expect(dialog).toBeHidden();
  await dismissToast(page, "Key add", "success");
  await expect(getSSHKeyRow(page, key.label)).toBeVisible();
}

async function deleteSSHKeyRow(page: Page, key: SSHKeyFixture) {
  const row = getSSHKeyRow(page, key.label);
  await expect(row).toBeVisible();
  const moreButton = row.getByRole("button", { name: "More" });
  await expect(moreButton).toBeEnabled();
  await moreButton.click();
  const deleteOption = page.getByRole("button", { name: "Delete" });
  await expect(deleteOption).toBeVisible();
  await expect(deleteOption).toBeEnabled();
  await deleteOption.click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("Delete SSH Key?");
  await expect(dialog.getByLabel("Label")).toHaveValue(key.label);
  await expect(dialog.getByLabel("Public key")).toHaveValue(key.value);
  const confirmButton = dialog.getByRole("button", { name: "Delete" });
  await expect(confirmButton).toBeEnabled();
  await confirmButton.click();
  await expect(dialog).toBeHidden();
  await expect(getSSHKeyRow(page, key.label)).toHaveCount(0);
}

async function manageSSHKeys(page: Page, isMe: boolean, keys: SSHKeyFixture[]) {
  await test.step("'Add SSH Key' button is visible with no saved keys", async () => {
    await expectAddSSHKeyButton(page, { first: true, isMe });
  });

  await test.step("adds the first dummy SSH key", async () => {
    await addSSHKey(page, keys[0]);
  });

  await test.step("'Add SSH Key' button is visible with saved keys", async () => {
    await expectAddSSHKeyButton(page, { isMe });
  });

  await test.step("adds the second dummy SSH key", async () => {
    await addSSHKey(page, keys[1]);
  });

  await test.step("both dummy keys are listed", async () => {
    for (const key of keys) {
      await expect(getSSHKeyRow(page, key.label)).toBeVisible();
    }
  });

  await test.step("clean up keys", async () => {
    for (const key of keys) {
      await deleteSSHKeyRow(page, key);
    }
  });

  await test.step("the panel is back to the empty state", async () => {
    await expectAddSSHKeyButton(page, { first: true, isMe });
  });
}

[TEST_USER, ADMIN_USER].forEach(userInfo => {
  test(`'${userInfo.user}' user can add and delete their own SSH keys`, async ({
    page,
  }) => {
    await test.step("login ", async () => {
      await login(page, userInfo);
    });
    await test.step("switch to linked accounts tab", async () => {
      await changeTabPanel(page, "LINKED ACCOUNTS");
    });

    await manageSSHKeys(page, true, makeDummySSHKeys(randomString(4)));

    await test.step("logout", async () => {
      await logout(page);
    });
  });
});

testAdmin(
  "admin can add and delete SSH keys on behalf of the test user",
  async ({ signedUpPage }) => {
    const page = signedUpPage;
    await test.step("enable admin mode", async () => {
      await enableAdminMode(page);
    });
    await test.step("navigate to Test User page", async () => {
      await navigateToTestUserPage(
        page,
        `${TEST_USER.firstName} ${TEST_USER.lastName}`
      );
    });
    await test.step("switch to linked accounts tab", async () => {
      await changeTabPanel(page, "LINKED ACCOUNTS");
    });
    await manageSSHKeys(page, false, makeDummySSHKeys(randomString(4)));
  }
);
