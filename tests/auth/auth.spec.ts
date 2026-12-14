import {
  testAdmin,
  testUser,
  enableAdminMode,
  disableAdminMode,
  TEST_USER,
  ADMIN_USER,
  UserInfo,
  login,
  logout,
  test,
  expect,
} from "./fixture";

const unprivilegedPages = [
  { url: "/groups", heading: "Groups", personalHeading: "My groups" },
  { url: "/clients", heading: "Clients", personalHeading: "My clients" },
];

const privilegedPages = [
  { url: "/users", heading: "Users" },
  { url: "/requests", heading: "Requests" },
  { url: "/scopes", heading: "Scopes" },
  { url: "/policies", heading: "Scope Policies" },
  { url: "/aup", heading: "Acceptable Usage Policy" },
];

[TEST_USER, ADMIN_USER].forEach(async (userInfo: UserInfo) => {
  test(`user '${userInfo.user}' cannot see privileged pages in user mode`, async ({
    page,
  }) => {
    await test.step("login", async () => {
      await login(page, userInfo);
    });

    await testAdmin.step("navbar has exactly five buttons", async () => {
      await page.goto("./");
      await page.waitForURL("./users/me");
      const navbar = page.getByRole("navigation");
      const navigationButtons = navbar.getByRole("link");
      await expect(navigationButtons).toHaveCount(5);
    });

    for (const p of unprivilegedPages) {
      await testAdmin.step(`'${p.url}' is visible`, async () => {
        await page.goto(`.${p.url}`);
        await page.waitForURL(`.${p.url}`);
        const heading = page.getByRole("heading", {
          name: p.personalHeading,
          exact: true,
        });
        await expect(heading).toBeVisible();
      });
    }

    for (const p of privilegedPages) {
      await testAdmin.step(`'${p.url}' redirects to '/users/me'`, async () => {
        await page.goto(`.${p.url}`);
        await page.waitForURL("./users/me");
      });
    }

    await test.step("logout", async () => {
      await logout(page);
    });
  });
});

testAdmin(
  "admin can see privileged pages in admin mode",
  async ({ signedUpPage }) => {
    const page = signedUpPage;

    await testAdmin.step("login", async () => {
      await page.goto("./");
      await expect(
        page.getByLabel("Username").filter({ visible: true })
      ).toHaveValue("admin");
    });

    await testAdmin.step("enable admin mode", async () => {
      await enableAdminMode(page);
    });

    await testAdmin.step("navbar has exactly ten buttons", async () => {
      await page.goto("./");
      await page.waitForURL("./users/me");
      const navbar = page.getByRole("navigation");
      const navigationButtons = navbar.getByRole("link");
      await expect(navigationButtons).toHaveCount(10);
    });

    for (const p of privilegedPages) {
      await testAdmin.step(`'${p.url}' is visible`, async () => {
        await page.goto(`.${p.url}`);
        await page.waitForURL(`.${p.url}`);
        const heading = page.getByRole("heading", {
          name: p.heading,
          exact: true,
        });
        await expect(heading).toBeVisible();
      });
    }

    await testAdmin.step("disable admin mode", async () => {
      await disableAdminMode(signedUpPage);
      await page.waitForURL("./users/me");
    });
  }
);

testUser("user cannot enable admin mode", async ({ signedUpPage }) => {
  await testUser.step("login", async () => {
    await signedUpPage.goto("./");
    await expect(
      signedUpPage.getByLabel("Username").filter({ visible: true })
    ).toHaveValue("test");
  });

  await testUser.step("try enabling admin mode", async () => {
    const userMenuBtn = signedUpPage.getByLabel("Open user menu");
    await expect(userMenuBtn).toBeVisible();
    await expect(userMenuBtn).toBeEnabled();
    await userMenuBtn.click();
    const userMenu = signedUpPage.getByLabel("User menu", { exact: true });
    await expect(userMenu).toBeVisible();
    await expect(
      userMenu.getByRole("button", { name: "Admin mode" })
    ).toBeHidden();
    await userMenuBtn.click();
    await expect(userMenu).toBeHidden();
  });
});
