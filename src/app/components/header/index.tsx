// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { AdminModeBanner } from "@/components/banners";
import { ToggleDrawerButton } from "@/components/drawer/toggle-drawer-button";
import { Gravatar } from "@/components/gravatar";
import Notifications from "@/components/notifications";
import { ProgressBar } from "@/components/progress-bar";
import { fetchMe } from "@/services/me";
import { settings } from "@/config";
import { UserPopover } from "./user-popover";

type HeaderProps = {
  hasRoleAdmin?: boolean;
  isAdmin?: boolean;
};

export async function Header(props: Readonly<HeaderProps>) {
  const { hasRoleAdmin, isAdmin } = props;
  const organization = settings.IAM_DASHBOARD_ORGANIZATION_NAME;
  const user = await fetchMe();
  const email = user.emails?.[0]?.value;
  const avatar = <Gravatar email={email} />;
  return (
    <header className="dark:bg-sky-980 sticky top-0 z-10 min-h-14 bg-sky-900">
      <ProgressBar />
      <div className="flex justify-between px-4 py-2 text-white md:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <ToggleDrawerButton />
          <h2 className="truncate text-xl font-light text-white">
            IAM for <b>{organization}</b>
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && <Notifications />}
          <UserPopover
            hasRoleAdmin={hasRoleAdmin}
            isAdmin={isAdmin}
            user={user}
            avatar={avatar}
          />
        </div>
      </div>
      {isAdmin && <AdminModeBanner />}
    </header>
  );
}
