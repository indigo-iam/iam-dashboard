// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { TabPanel } from "@/components/tabs";
import { BrowserCertificate } from "@/models/certs";
import { Certificate, OidcId, SamlId, SSHKey } from "@/models/indigo-user";
import { OidcAccounts } from "./oidc";
import { SamlAccounts } from "./saml";
import { Certificates } from "./certificates";
import { SSHKeys } from "./ssh-keys";

type LinkedAccountsProps = {
  isMe: boolean;
  userId: string;
  userName: string;
  userFormattedName: string;
  oidcIds: OidcId[];
  samlIds: SamlId[];
  certificates: Certificate[];
  sshKeys: SSHKey[];
  browserCertificate: BrowserCertificate | null;
  isAdmin: boolean;
};

export function LinkedAccounts(props: Readonly<LinkedAccountsProps>) {
  const {
    isMe,
    userId,
    userName,
    userFormattedName,
    oidcIds,
    samlIds,
    certificates,
    sshKeys,
    browserCertificate,
    isAdmin,
  } = props;
  return (
    <TabPanel variant="plain" className="space-y-4">
      <OidcAccounts
        userId={userId}
        oidcIds={oidcIds}
        userFormattedName={userFormattedName}
        isAdmin={isAdmin}
        isMe={isMe}
      />
      <SamlAccounts userId={userId} samlIds={samlIds} isMe={isMe} />
      <Certificates
        isMe={isMe}
        userId={userId}
        userName={userName}
        userFormattedName={userFormattedName}
        certificates={certificates}
        browserCertificate={browserCertificate}
        isAdmin={isAdmin}
      />
      <SSHKeys userId={userId} sshKeys={sshKeys} isMe={isMe} />
    </TabPanel>
  );
}
