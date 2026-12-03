// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { IdentificationIcon } from "@heroicons/react/24/outline";

import { Panel } from "@/components/layout";
import { ListItem, UnorderedList } from "@/components/list";
import { BrowserCertificate } from "@/models/certs";
import { Certificate } from "@/models/indigo-user";
import { dateToHuman, getNow } from "@/utils/dates";

import LinkCertificateButton from "./link-certificate-button";
import CertificateOptions from "./options";
import { LinkCertificatesPopover } from "./popover";

type CertificateViewProps = {
  isAdmin: boolean;
  userId: string;
  userFormattedName: string;
  cert: Certificate;
};

function CertificateView(props: Readonly<CertificateViewProps>) {
  const { isAdmin, userId, userFormattedName, cert } = props;
  const [proxyExpired, proxyExpirationTime] = (() => {
    if (!cert.proxyExpirationTime) {
      return [false, undefined];
    }
    const expirationTime = new Date(cert.proxyExpirationTime);
    const expired = expirationTime.getTime() < getNow();
    return [expired, dateToHuman(new Date(cert.proxyExpirationTime))];
  })();
  return (
    <ListItem>
      <div className="grow space-y-2">
        <p className="text-gray-950 dark:text-gray-200">{cert.display}</p>
        <div className="flex flex-col gap-0.5">
          <p className="text-xs">Subject {cert.subjectDn}</p>
          <p className="text-xs">Issuer {cert.issuerDn}</p>
          {cert.hasProxyCertificate && (
            <p className="text-xs font-semibold">
              Has proxy certificate.
              {proxyExpirationTime && (
                <>{` Proxy ${proxyExpired ? "expired" : "expires"} ${proxyExpirationTime}.`}</>
              )}
            </p>
          )}
        </div>
      </div>
      <CertificateOptions
        isAdmin={isAdmin}
        userId={userId}
        userFormattedName={userFormattedName}
        certificate={cert}
      />
    </ListItem>
  );
}

type CertificateListProps = {
  isAdmin: boolean;
  isMe: boolean;
  userId: string;
  userName: string;
  userFormattedName: string;
  certificates: Certificate[];
};

function CertificateList(props: Readonly<CertificateListProps>) {
  const {
    isAdmin, //
    isMe,
    userId,
    userName,
    userFormattedName,
    certificates,
  } = props;
  if (certificates.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4">
        <IdentificationIcon className="size-16 text-gray-500 dark:text-gray-300" />
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm">
            {isAdmin
              ? "Link a X.509 certificate to the user account"
              : "Asks an administrator to link a X.509 certificate to your account"}
          </p>
          {isAdmin && (
            <LinkCertificateButton
              userId={userId}
              userName={userName}
              isAdmin={isAdmin}
              isMe={isMe}
              variant="solid"
            />
          )}
        </div>
      </div>
    );
  }
  return (
    <UnorderedList>
      {certificates.map(cert => (
        <CertificateView
          isAdmin={isAdmin}
          key={cert.subjectDn + cert.issuerDn}
          userId={userId}
          userFormattedName={userFormattedName}
          cert={cert}
        />
      ))}
    </UnorderedList>
  );
}

type BrowserCertificateViewProps = {
  className?: string;
  subjectDn: string;
};

function BrowserCertificateView(props: Readonly<BrowserCertificateViewProps>) {
  const { className, subjectDn } = props;
  return (
    <div className={className} data-testid="authn-cert-message">
      <p className="text-sm">
        You authenticated with certificate <b>{subjectDn}</b> which has not been
        linked to this account.
      </p>
      <p className="text-xs text-gray-500">
        Link the certificate to your account to login in your organization with
        it.
      </p>
    </div>
  );
}

type CertificateProps = {
  isMe: boolean;
  userId: string;
  userName: string;
  userFormattedName: string;
  certificates: Certificate[];
  browserCertificate: BrowserCertificate | null;
  isAdmin: boolean;
};

export function Certificates(props: Readonly<CertificateProps>) {
  const {
    isMe, //
    userId,
    userName,
    userFormattedName,
    certificates,
    browserCertificate,
    isAdmin,
  } = props;

  const certAlreadyLinked = certificates.some(
    c => c.pemEncodedCertificate === browserCertificate?.pemEncodedCertificate
  );

  const canSelfLink = isMe && !!browserCertificate && !certAlreadyLinked;

  if (certificates.length === 0) {
    return (
      <Panel>
        <div className="flex items-center justify-between">
          <h2>X.509 certificates</h2>
        </div>
        <div className="flex flex-col items-center">
          <IdentificationIcon className="size-12 text-gray-400" />
          {isAdmin && isMe && (
            <div className="flex flex-col items-center gap-2">
              {canSelfLink ? (
                <BrowserCertificateView
                  subjectDn={browserCertificate.subjectDn}
                />
              ) : (
                <p className="text-sm">
                  Install a certificate into your browser to link it to your
                  account.
                </p>
              )}
              <div className="flex gap-2">
                {canSelfLink && (
                  <LinkCertificateButton
                    userId={userId}
                    userName={userName}
                    isAdmin={isAdmin}
                    isMe={isMe}
                    browserCertificate={browserCertificate}
                    variant="solid"
                  />
                )}
                <LinkCertificateButton
                  userId={userId}
                  userName={userName}
                  isAdmin={isAdmin}
                  isMe={isMe}
                  variant="solid"
                />
              </div>
            </div>
            //isAdmin && isMe
          )}
          {isAdmin && !isMe && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm">
                Add a certificate to the user&apos;s account.
              </p>
              <LinkCertificateButton
                userId={userId}
                userName={userName}
                isAdmin={isAdmin}
                isMe={isMe}
                variant="solid"
              />
            </div>
          )}
          {isMe &&
            !isAdmin &&
            (canSelfLink ? (
              <div className="flex flex-col items-center gap-2">
                <BrowserCertificateView
                  subjectDn={browserCertificate.subjectDn}
                />
                <LinkCertificateButton
                  userId={userId}
                  userName={userName}
                  isAdmin={isAdmin}
                  isMe={isMe}
                  browserCertificate={browserCertificate}
                  variant="solid"
                />
              </div>
            ) : (
              <p className="text-center text-sm">
                Install a certificate into your browser to link it to your
                account or ask an administrator to add a certificate for you.
              </p>
            ))}
        </div>
      </Panel>
    );
  }

  return (
    <Panel>
      <div className="flex items-center justify-between">
        <h2>X.509 certificates</h2>
        <LinkCertificatesPopover
          userId={userId}
          userName={userName}
          browserCertificate={browserCertificate}
          isAdmin={isAdmin}
          canSelfLink={canSelfLink}
          isMe={isMe}
        />
      </div>
      <div className="space-y-4 divide-y">
        <CertificateList
          isAdmin={isAdmin}
          isMe={isMe}
          userId={userId}
          userName={userName}
          userFormattedName={userFormattedName}
          certificates={certificates}
        />
        {canSelfLink && (
          <BrowserCertificateView subjectDn={browserCertificate.subjectDn} />
        )}
      </div>
    </Panel>
  );
}
