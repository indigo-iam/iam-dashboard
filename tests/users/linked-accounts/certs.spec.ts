// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { Page } from "@playwright/test";
import {
  test,
  testWithClientCerts,
  login,
  TEST_USER,
  ADMIN_USER,
  enableAdminMode,
  expect,
  logout,
  testAdmin,
  testUser,
} from "../../auth/fixture";
import {
  changeTabPanel,
  dismissToast,
  navigateToTestUserPage,
} from "../../utils";
import fs from "fs";

async function openLinkCertificatePopover(page: Page) {
  const button = page.getByRole("button", { name: "Link certificates" });
  await expect(button).toHaveAttribute("popovertarget");
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  const popoverId = await button.getAttribute("popovertarget");
  const popover = page.locator(`#${popoverId}`);
  if (await popover.isHidden()) {
    await button.click();
  }
  await expect(popover).toBeVisible();
  return popover;
}

async function openLinkProxyDialog(page: Page) {
  await openLinkCertificatePopover(page);
  const dialog = page.getByRole("dialog").filter({ visible: true });
  const linkProxyButton = page.getByRole("button", {
    name: "Add proxy certificate",
  });
  await expect(linkProxyButton).toBeEnabled();
  await linkProxyButton.click();
  const heading = dialog.getByRole("heading");
  await expect(heading).toHaveText("Add managed X.509 proxy certificate?");
  await expect(heading).toBeVisible();
  return dialog;
}

async function getX509Panel(page: Page) {
  const panelHeading = page.getByRole("heading", {
    name: "X.509 certificates",
  });
  await expect(panelHeading).toBeVisible();
  return panelHeading.locator("../..");
}

async function getCertAuthNMessage(page: Page) {
  const x509 = await getX509Panel(page);
  return x509.getByTestId("authn-cert-message");
}

async function linkCertificate(page: Page, first: boolean) {
  const pem = fs.readFileSync("assets/trust/test0.cert.pem").toString();
  if (!first) {
    await openLinkCertificatePopover(page);
  }
  const dialog = page.getByRole("dialog").filter({ visible: true });
  const linkCertificateButton = page.getByRole("button", {
    name: "Add custom certificate",
  });
  await expect(linkCertificateButton).toBeEnabled();
  await linkCertificateButton.click();
  const heading = dialog.getByRole("heading");
  await expect(heading).toHaveText("Add custom certificate");
  await expect(heading).toBeVisible();
  const label = dialog.getByLabel("Label");
  await label.fill("test-cert");
  const textarea = dialog.getByLabel("Certificate");
  await textarea.fill(pem);
  const confirm = dialog.getByRole("button", { name: "Confirm" });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await dismissToast(page, "Certificate linked to account", "success");
  return dialog;
}

async function linkProxyCertificate(page: Page) {
  const pem = fs.readFileSync("assets/trust/proxy.d/0.pem").toString();
  const dialog = await openLinkProxyDialog(page);
  const textarea = dialog.getByLabel("Proxy certificate");
  await expect(textarea).toHaveAttribute("required");
  await textarea.fill(pem);
  const confirm = dialog.getByRole("button", { name: "Confirm" });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await dismissToast(page, "Proxy certificate successfully added", "success");
  return dialog;
}

async function linkBrowserCertificate(page: Page, first: boolean) {
  if (!first) {
    await openLinkCertificatePopover(page);
  }
  const dialog = page.getByRole("dialog").filter({ visible: true });
  const linkCertificateButton = page.getByRole("button", {
    name: "Link browser certificate",
  });
  await expect(linkCertificateButton).toBeEnabled();
  await linkCertificateButton.click();
  const heading = dialog.getByRole("heading");
  await expect(heading).toHaveText("Link browser certificate?");
  await expect(heading).toBeVisible();
  const confirm = dialog.getByRole("button", { name: "Confirm" });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await dismissToast(page, "Certificate linked to account", "success");
  const x509 = await getX509Panel(page);
  const cert = x509.getByRole("listitem").last().getByRole("paragraph");
  await expect(cert).toHaveText([
    first ? "cert-0" : "cert-1",
    "Subject CN=test,O=IGI,C=IT",
    "Issuer CN=Test CA,O=INFN,C=IT",
  ]);
}

async function unlinkCertificate(page: Page) {
  const panelHeading = page.getByRole("heading", {
    name: "X.509 certificates",
  });
  await expect(panelHeading).toBeVisible();
  const x509 = panelHeading.locator("../..");
  const certs = x509.getByRole("listitem").filter({ hasText: "test-cert" });
  const options = certs.getByRole("button", { name: "More" });
  await options.click();

  const unlinkBtn = page.getByRole("button", {
    name: "Unlink certificate",
  });
  await expect(unlinkBtn).toBeEnabled();
  await unlinkBtn.click();
  const dialog = page.getByRole("dialog").filter({ visible: true });
  const heading = dialog.getByRole("heading").first();
  await expect(heading).toHaveText("Unlink X.509 certificate?");
  const confirm = dialog.getByRole("button", { name: "Confirm" });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  return dialog;
}

testAdmin(
  "admin can link certificate and proxy on themselves",
  async ({ signedUpPage }) => {
    const page = signedUpPage;
    await changeTabPanel(page, "LINKED ACCOUNTS");

    const panelHeading = page.getByRole("heading", {
      name: "X.509 certificates",
    });
    await expect(panelHeading).toBeVisible();
    const x509 = panelHeading.locator("../..");
    await expect(x509).toBeVisible();
    await openLinkCertificatePopover(page);

    await test.step("'Link proxy certificate' button is visible", async () => {
      const linkProxyButton = page.getByRole("button", {
        name: "Add proxy certificate",
      });
      await expect(linkProxyButton).toBeVisible();
    });

    await test.step("'Link certificate' button is not visible", async () => {
      const linkCertificateButton = page.getByRole("button", {
        name: "Add custom certificate",
      });
      await expect(linkCertificateButton).toBeHidden();
    });

    await test.step("enable admin mode", async () => {
      await enableAdminMode(page);
    });

    await test.step("'Link proxy certificate' button is visible", async () => {
      await openLinkCertificatePopover(page);
      const linkProxyButton = page.getByRole("button", {
        name: "Add proxy certificate",
      });
      await expect(linkProxyButton).toBeVisible();
      await expect(linkProxyButton).toBeEnabled();
    });

    await test.step("'Link certificate' button is visible", async () => {
      await openLinkCertificatePopover(page);
      const linkCertificateButton = page.getByRole("button", {
        name: "Add custom certificate",
      });
      await expect(linkCertificateButton).toBeVisible();
      await expect(linkCertificateButton).toBeEnabled();
    });

    await test.step("add valid certificate", async () => {
      const dialog = await linkCertificate(page, false);
      await expect(dialog).toBeHidden();
      await expect(x509).toBeVisible();
      const certs = x509.getByRole("listitem");
      await expect(certs).toHaveCount(2);
      const cert = certs.last().getByRole("paragraph");
      await expect(cert).toHaveText([
        "test-cert",
        "Subject CN=test,O=IGI,C=IT",
        "Issuer CN=Test CA,O=INFN,C=IT",
      ]);
    });

    await test.step("link valid proxy certificate", async () => {
      const dialog = await linkProxyCertificate(page);
      await expect(dialog).toBeHidden();
      const cert = x509.getByRole("listitem").last().getByRole("paragraph");
      await expect(cert).toHaveText([
        "test-cert",
        "Subject CN=test,O=IGI,C=IT",
        "Issuer CN=Test CA,O=INFN,C=IT",
        /Has proxy certificate. Proxy expires in \d days{0,1}.$/,
      ]);
    });

    await test.step("unlink their own certificate", async () => {
      const dialog = await unlinkCertificate(page);
      await expect(dialog).toBeHidden();
      await dismissToast(page, "Certificate unlinked", "success");
      const cert = x509.getByRole("listitem").last().getByRole("paragraph");
      await expect(cert).toHaveText([
        "test2 cert",
        "Subject CN=test2,O=IGI,C=IT",
        "Issuer CN=Test CA,O=IGI,C=IT",
      ]);
    });
  }
);

testUser(
  "user cannot add proxy without a valid certificate",
  async ({ signedUpPage }) => {
    const page = signedUpPage;

    await test.step("switch to linked account tab", async () => {
      await changeTabPanel(page, "LINKED ACCOUNTS");
    });

    await test.step("cannot add proxy because there are no certificates", async () => {
      const x509 = await getX509Panel(page);
      await expect(x509).toBeVisible();
      await expect(x509.getByRole("paragraph")).toHaveText(
        "Install a certificate into your browser to link it to your account or ask an administrator to add a certificate for you."
      );
      const button = page.getByRole("button", { name: "Link certificates" });
      await expect(button).toBeHidden();
    });
  }
);

testUser("user cannot link browser certificate", async ({ signedUpPage }) => {
  const page = signedUpPage;
  await test.step("switch to linked account tab", async () => {
    await changeTabPanel(page, "LINKED ACCOUNTS");
  });
  await test.step("client authentication is not shown", async () => {
    await expect(await getCertAuthNMessage(page)).toBeHidden();
    const x509 = await getX509Panel(page);
    await expect(
      x509.getByText(
        "Install a certificate into your browser to link it to your account or ask an administrator to add a certificate for you."
      )
    ).toBeVisible();
  });
});

testAdmin("admin cannot link browser certificate", async ({ signedUpPage }) => {
  const page = signedUpPage;
  await test.step("switch to linked account tab", async () => {
    await changeTabPanel(page, "LINKED ACCOUNTS");
  });
  await test.step("client authentication is not shown", async () => {
    await expect(await getCertAuthNMessage(page)).toBeHidden();
    const x509 = await getX509Panel(page);
    await expect(x509.getByText("test2 cert")).toBeVisible();
  });
});

for (const user of [TEST_USER, ADMIN_USER]) {
  testWithClientCerts(
    `user ${user.user} can link their browser certificate`,
    async ({ page }) => {
      await test.step("login as test user", async () => {
        await login(page, user);
      });

      await test.step("switch to linked account tab", async () => {
        await changeTabPanel(page, "LINKED ACCOUNTS");
      });

      await test.step("certificate authentication is shown", async () => {
        await expect(await getCertAuthNMessage(page)).toBeVisible();
      });

      await test.step("link the certificate", async () => {
        await linkBrowserCertificate(page, user.user === "test");
        const x509 = await getX509Panel(page);
        const cert = x509.getByRole("listitem").last().getByRole("paragraph");
        await expect(cert).toHaveText([
          user.user === "test" ? "cert-0" : "cert-1",
          "Subject CN=test,O=IGI,C=IT",
          "Issuer CN=Test CA,O=INFN,C=IT",
        ]);
      });

      await test.step("client authentication is not shown", async () => {
        await expect(await getCertAuthNMessage(page)).toBeHidden();
      });

      await test.step("unlink the certificate", async () => {
        const x509 = await getX509Panel(page);
        const listitem = x509.getByRole("listitem").last();
        const options = listitem.getByRole("button", { name: "More" });
        await expect(options).toBeEnabled();
        await options.click();
        const unlinkBtn = page.getByRole("button", {
          name: "Unlink certificate",
        });
        await expect(unlinkBtn).toBeEnabled();
        await unlinkBtn.click();
        const dialog = page.getByRole("dialog").filter({ visible: true });
        const confirm = dialog.getByRole("button", { name: "Confirm" });
        await expect(confirm).toBeEnabled();
        await confirm.click();
        await expect(dialog).toBeHidden();
        await dismissToast(page, "Certificate unlinked", "success");
        if (user.user === "test") {
          await expect(listitem).toHaveCount(0);
        }
        if (user.user === "admin") {
          await expect(listitem).toHaveCount(1);
        }
      });

      await test.step("certificate authentication is shown", async () => {
        await expect(await getCertAuthNMessage(page)).toBeVisible();
      });

      await test.step("logout", async () => {
        await logout(page);
      });
    }
  );
}

testWithClientCerts(
  "admin cannot link their browser certificate against another user",
  async ({ page }) => {
    await test.step("login as admin user", async () => {
      await login(page, ADMIN_USER);
    });

    await test.step("enable admin mode", async () => {
      await enableAdminMode(page);
    });

    await test.step("switch to linked account tab", async () => {
      await changeTabPanel(page, "LINKED ACCOUNTS");
    });

    await test.step("certificate authentication is shown", async () => {
      await expect(await getCertAuthNMessage(page)).toBeVisible();
    });

    await test.step("navigate to 'user' page", async () => {
      await navigateToTestUserPage(
        page,
        `${TEST_USER.firstName} ${TEST_USER.lastName}`
      );
    });

    await test.step("switch to linked account tab", async () => {
      await changeTabPanel(page, "LINKED ACCOUNTS");
    });

    await test.step("client authentication is not shown", async () => {
      await expect(await getCertAuthNMessage(page)).toBeHidden();
    });

    await test.step("logout", async () => {
      await logout(page);
    });
  }
);

test.describe("admin assigns certificate to user and user self-assigns proxy", () => {
  testAdmin(
    "admin can assign certificate to user",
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
        const saveBtn = page.getByRole("button", { name: "Save changes" });
        await expect(saveBtn).toBeEnabled();
        const email = page.getByLabel("Email");
        await expect(email).toHaveValue("test@iam.test");
      });

      await test.step("select linked account tab", async () => {
        await changeTabPanel(page, "LINKED ACCOUNTS");
      });

      await test.step("link cert to user", async () => {
        const x509 = await getX509Panel(page);
        await expect(x509.getByRole("paragraph")).toHaveText(
          "Add a certificate to the user's account."
        );
        const dialog = await linkCertificate(page, true);
        await expect(dialog).toBeHidden();
      });
    }
  );

  testUser(
    "user can assign to themselves a proxy certificate",
    async ({ signedUpPage }) => {
      const page = signedUpPage;

      await test.step("switch to linked account tab", async () => {
        await changeTabPanel(page, "LINKED ACCOUNTS");
      });

      await test.step("user can link a proxy", async () => {
        const dialog = await openLinkProxyDialog(page);
        const confirmButton = dialog.getByRole("button", { name: "Confirm" });
        const cancelButton = dialog.getByRole("button", { name: "Cancel" });
        await expect(confirmButton).toBeEnabled();
        await cancelButton.click();
        await expect(dialog).toBeHidden();
      });

      await test.step("user cannot link a bad formed proxy", async () => {
        const dialog = await openLinkProxyDialog(page);
        const textarea = dialog.getByLabel("Proxy certificate");
        await expect(textarea).toBeVisible();
        await textarea.fill("foobazbar");
        const confirmButton = dialog.getByRole("button", { name: "Confirm" });
        await expect(confirmButton).toBeEnabled();
        await confirmButton.click();
        await expect(dialog).toBeVisible();
        await dismissToast(page, "Failed to add proxy certificate", "error");
        // const error = page.getByRole("paragraph");
        // await expect(error).toHaveText(
          // "Error reading proxy certificate from string: Private key was not found in the PEM keystore (0 certificate(s) was (were) found)."
        // );
        const cancelButton = dialog.getByRole("button", { name: "Cancel" });
        await expect(cancelButton).toBeEnabled();
        await cancelButton.click();
        await expect(dialog).toBeHidden();
      });
    }
  );

  testUser(
    "user can unlink the certificate and its proxy",
    async ({ signedUpPage }) => {
      const page = signedUpPage;

      await test.step("select linked account tab", async () => {
        await changeTabPanel(page, "LINKED ACCOUNTS");
      });

      await test.step("unlink certificate", async () => {
        await unlinkCertificate(page);
      });
    }
  );

  testAdmin(
    "admin cannot link proxy certificate to another user",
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

      await test.step("select linked account tab", async () => {
        await changeTabPanel(page, "LINKED ACCOUNTS");
      });

      await test.step("ensure the user has a certificate", async () => {
        const x509 = await getX509Panel(page);
        const certs = x509.getByRole("listitem");
        if ((await certs.count()) === 0) {
          const dialog = await linkCertificate(page, true);
          await expect(dialog).toBeHidden();
        }
        await expect(certs).not.toHaveCount(0);
      });

      await test.step("'Add proxy certificate' is not offered", async () => {
        const popover = await openLinkCertificatePopover(page);
        const proxyOption = popover.getByRole("button", {
          name: "Add proxy certificate",
        });
        await expect(proxyOption).toBeHidden();
      });

      await test.step("'Add custom certificate' is still offered", async () => {
        const popover = await openLinkCertificatePopover(page);
        const customOption = popover.getByRole("button", {
          name: "Add custom certificate",
        });
        await expect(customOption).toBeVisible();
        await expect(customOption).toBeEnabled();
      });

      await test.step("cleanup: leave the user without certificates", async () => {
        const dialog = await unlinkCertificate(page);
        await expect(dialog).toBeHidden();
        await dismissToast(page, "Certificate unlinked", "success");
        const x509 = await getX509Panel(page);
        await expect(x509.getByRole("listitem")).toHaveCount(0);
      });
    }
  );
});
