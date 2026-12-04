// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { useState } from "react";
import {
  CheckBadgeIcon,
  GlobeAltIcon,
  ListBulletIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";

import {
  Popover,
  PopoverButton,
  PopoverOption,
  PopoverPanel,
} from "@/components/popover";
import { BrowserCertificate } from "@/models/certs";

import {
  LinkBrowserCertificateModal,
  LinkCustomCertificateModal,
  LinkProxyCertificateModal,
} from "../modals";

type LinkCertificatesPopoverProps = {
  userId: string;
  userName: string;
  browserCertificate: BrowserCertificate | null;
  canSelfLink: boolean;
  isAdmin: boolean;
  isMe: boolean;
};

export function LinkCertificatesPopover(
  props: Readonly<LinkCertificatesPopoverProps>
) {
  const {
    userId, //
    userName,
    browserCertificate,
    canSelfLink,
    isAdmin,
    isMe,
  } = props;
  const [show, setShow] = useState<"BROWSER" | "CUSTOM" | "PROXY">();
  const close = () => setShow(undefined);

  return (
    <>
      <Popover>
        <PopoverButton
          variant="plain"
          name="Link certificates"
          className="size-6 cursor-pointer rounded text-gray-600 hover:text-gray-800 dark:text-gray-400"
        >
          <ListBulletIcon />
        </PopoverButton>
        <PopoverPanel>
          {browserCertificate && canSelfLink && (
            <PopoverOption onClick={() => setShow("BROWSER")}>
              <GlobeAltIcon className="size-5" />
              Link browser certificate
            </PopoverOption>
          )}
          {isMe && (
            <PopoverOption onClick={() => setShow("PROXY")}>
              <CheckBadgeIcon className="size-5" />
              Add proxy certificate
            </PopoverOption>
          )}
          {isAdmin && (
            <PopoverOption onClick={() => setShow("CUSTOM")}>
              <PencilSquareIcon className="size-5" />
              Add custom certificate
            </PopoverOption>
          )}
        </PopoverPanel>
      </Popover>
      {browserCertificate && canSelfLink && (
        <LinkBrowserCertificateModal
          show={show === "BROWSER"}
          onClose={close}
          userName={userName}
          browserCertificate={browserCertificate}
        />
      )}
      {isMe && (
        <LinkProxyCertificateModal
          show={show === "PROXY"}
          onClose={close}
          userName={userName}
        />
      )}
      {isAdmin && (
        <LinkCustomCertificateModal
          show={show === "CUSTOM"}
          onClose={close}
          isAdmin={isAdmin}
          userId={userId}
          userName={userName}
        />
      )}
    </>
  );
}
