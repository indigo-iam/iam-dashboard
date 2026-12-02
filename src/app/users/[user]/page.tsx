// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { redirect } from "next/navigation";
import { UserIcon } from "@heroicons/react/24/solid";

import { getSession, isUserAdmin } from "@/auth";
import { Tab, TabGroup, TabList, TabPanels } from "@/components/tabs";
import { Container, Header, Section } from "@/components/layout";
import { getBrowserClientCertificate } from "@/services/certs";
import { fetchMe } from "@/services/me";
import { fetchUser, statusMFA } from "@/services/users";
import {
  AttributesAndLabels,
  General,
  LinkedAccounts,
  UserClients,
  UserGroups,
  ApprovedSites,
  ActiveTokens,
} from "./components";

type UserPageProps = {
  params: Promise<{ user: string }>;
  searchParams?: Promise<{ count?: string; page?: string }>;
};

export default async function UserPage(props: Readonly<UserPageProps>) {
  const session = await getSession();
  if (!session) {
    redirect("/signin");
  }
  const userIdParam = (await props.params).user;
  const isMe = userIdParam === "me" || userIdParam === session.user.sub;

  const user = isMe ? await fetchMe() : await fetchUser(userIdParam);
  if (!user) {
    return <h1>User not found</h1>;
  }

  const searchParams = await props.searchParams;
  const isAdmin = await isUserAdmin();
  if (!isMe && !isAdmin) {
    redirect("/");
  }
  const mfaEnabled = await statusMFA();
  const browserCertificate = await getBrowserClientCertificate();

  const userId = user.id;
  const userName = user.userName ?? "unknown userName";
  const userDisplay = user.displayName ?? "unknown user displayName";
  const userFormattedName = user.name?.formatted ?? "unknown user";
  const userGivenName = user.name?.givenName ?? "unknown name";
  const userFamilyName = user.name?.familyName ?? "unknown name";
  const userMiddleName = user.name?.middleName ?? null;
  const userEmail = user.emails?.[0].value ?? "unknown email";
  const userIsActive = user.active ?? false;
  const userGroups = user.groups;
  const userCreatedAt = user.meta?.created;
  const userLastModified = user.meta?.lastModified;
  const indigoUser = user["urn:indigo-dc:scim:schemas:IndigoUser"];
  const userAupSignatureTime = indigoUser?.aupSignatureTime ?? null;
  const userEndtime = indigoUser?.endTime;
  const userIsServiceAccount = indigoUser?.serviceAccount ?? false;
  const userAuthorities = indigoUser?.authorities ?? [];
  const oidcIds = indigoUser?.oidcIds ?? [];
  const samlIds = indigoUser?.samlIds ?? [];
  const certificates = indigoUser?.certificates ?? [];
  const sshKeys = indigoUser?.sshKeys ?? [];

  return (
    <Section>
      <Header>
        <UserIcon className="size-5" />
        <h2 className="text-base font-normal">{user.name?.formatted}</h2>
      </Header>
      <Container>
        <TabGroup>
          <TabList className="flex overflow-auto">
            <Tab>GENERAL</Tab>
            <Tab>GROUPS</Tab>
            {!isMe && <Tab>CLIENTS</Tab>}
            {isMe && <Tab>APPS AND WEBSITES</Tab>}
            {isMe && <Tab>ACTIVE TOKENS</Tab>}
            <Tab>LINKED ACCOUNTS</Tab>
            <Tab>ATTRIBUTES AND LABELS</Tab>
          </TabList>
          <TabPanels>
            <General
              isMe={isMe}
              mfaEnabled={mfaEnabled}
              userId={userId}
              userName={userName}
              userFormattedName={userFormattedName}
              userGivenName={userGivenName}
              userFamilyName={userFamilyName}
              userMiddleName={userMiddleName}
              userAupSignatureTime={userAupSignatureTime}
              userEmail={userEmail}
              userIsActive={userIsActive}
              userCreatedAt={userCreatedAt}
              userLastModified={userLastModified}
              userEndtime={userEndtime}
              userIsServiceAccount={userIsServiceAccount}
              userAuthorities={userAuthorities}
              isAdmin={isAdmin}
            />
            <UserGroups
              userId={userId}
              userName={userName}
              userDisplay={userDisplay}
              userFormattedName={userFormattedName}
              userEmail={userEmail}
              userGroups={userGroups ?? []}
              isAdmin={isAdmin}
              isMe={isMe}
            />
            {!isMe && (
              <UserClients
                userId={userId}
                isAdmin={isAdmin}
                page={searchParams?.page}
                count={searchParams?.count}
              />
            )}
            {isMe && <ApprovedSites isAdmin={isAdmin} />}
            {isMe && <ActiveTokens />}
            <LinkedAccounts
              isMe={isMe}
              userId={userId}
              userName={userName}
              userFormattedName={userFormattedName}
              oidcIds={oidcIds}
              samlIds={samlIds}
              certificates={certificates}
              sshKeys={sshKeys}
              browserCertificate={browserCertificate}
              isAdmin={isAdmin}
            />
            <AttributesAndLabels
              userId={userId}
              userFormattedName={userFormattedName}
              isAdmin={isAdmin}
              isMe={isMe}
            />
          </TabPanels>
        </TabGroup>
      </Container>
    </Section>
  );
}
