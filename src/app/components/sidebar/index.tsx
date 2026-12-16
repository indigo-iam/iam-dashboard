// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import {
  BuildingLibraryIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentCheckIcon,
  DocumentTextIcon,
  HomeIcon,
  InboxArrowDownIcon,
  CubeIcon,
  UserGroupIcon,
  UserIcon,
} from "@heroicons/react/24/solid";
import { ScaleIcon } from "@heroicons/react/16/solid";

import { Drawer, Link } from "@/components/drawer";
import NextLink from "next/link";
import { settings } from "@/config";
import { getLoginServiceVersion } from "@/services/actuator";

const {
  IAM_DASHBOARD_APP_VERSION,
  IAM_DASHBOARD_POLICY_URL,
  IAM_DASHBOARD_SUPPORT_URL,
  IAM_DASHBOARD_SCOPE_POLICY_MODE,
} = settings;

type LinksProps = {
  hasRoleAdmin?: boolean;
  isAdmin?: boolean;
};

function Links(props: Readonly<LinksProps>) {
  const { hasRoleAdmin, isAdmin } = props;
  if (hasRoleAdmin && isAdmin) {
    return (
      <div className="grow space-y-1">
        <Link title="Home" href="/users/me">
          <HomeIcon className="size-5" />
        </Link>
        <Link title="Users" href="/users">
          <UserIcon className="size-5" />
        </Link>
        <Link title="Groups" href="/groups">
          <UserGroupIcon className="size-5" />
        </Link>
        <Link title="Clients" href="/clients">
          <CubeIcon className="size-5" />
        </Link>
        <Link title="Requests" href="/requests">
          <InboxArrowDownIcon className="size-5" />
        </Link>
        <Link title="Scopes" href="/scopes">
          <ClipboardDocumentCheckIcon className="size-5" />
        </Link>
        {IAM_DASHBOARD_SCOPE_POLICY_MODE !== undefined && (
          <Link title="Policies" href="/policies">
            <ScaleIcon className="size-5" />
          </Link>
        )}
        <Link title="AUP" href="/aup">
          <DocumentTextIcon className="size-5" />
        </Link>
      </div>
    );
  } else {
    return (
      <div className="grow space-y-1">
        <Link title="Home" href="/users/me">
          <HomeIcon className="size-5" />
        </Link>
        <Link title={`${isAdmin ? "Groups" : "My groups"}`} href="/groups">
          <UserGroupIcon className="size-5" />
        </Link>
        <Link title={`${isAdmin ? "Client" : "My clients"}`} href="/clients">
          <CubeIcon className="size-5" />
        </Link>
      </div>
    );
  }
}

type SidebarProps = {
  hasRoleAdmin?: boolean;
  isAdmin?: boolean;
};

export async function Sidebar(props: Readonly<SidebarProps>) {
  const { hasRoleAdmin, isAdmin } = props;
  const loginServiceVersion = await getLoginServiceVersion();
  return (
    <Drawer>
      <div className="flex h-full flex-col">
        <nav className="mt-14 flex grow flex-col overflow-y-auto px-6 py-3">
          <Links hasRoleAdmin={hasRoleAdmin} isAdmin={isAdmin} />
          <div className="space-y-1">
            {IAM_DASHBOARD_POLICY_URL && (
              <Link title="Privacy Policy" href={IAM_DASHBOARD_POLICY_URL}>
                <BuildingLibraryIcon className="size-5" />
              </Link>
            )}
            {IAM_DASHBOARD_SUPPORT_URL && (
              <Link title="Support" href={IAM_DASHBOARD_SUPPORT_URL}>
                <ChatBubbleLeftRightIcon className="size-5" />
              </Link>
            )}
          </div>
        </nav>
        <div className="flex w-full justify-center gap-1 bg-slate-600 p-1 py-2 text-center text-xs font-light text-white">
          WebUI
          <NextLink
            className="text-blue-300 hover:underline"
            href={`https://github.com/indigo-iam/iam-dashboard/releases/v${IAM_DASHBOARD_APP_VERSION}`}
          >
            v{IAM_DASHBOARD_APP_VERSION}
          </NextLink>
          <span>-</span>
          <span>IAM</span>
          <NextLink
            className="text-blue-300 hover:underline"
            href={`https://github.com/indigo-iam/iam/releases/v${loginServiceVersion}`}
          >
            v{loginServiceVersion}
          </NextLink>
        </div>
      </div>
    </Drawer>
  );
}
