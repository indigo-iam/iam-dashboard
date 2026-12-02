// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { useState } from "react";

import { Button } from "@/components/buttons";
import { BrowserCertificate } from "@/models/certs";
import {
  LinkCustomCertificateModal,
  LinkBrowserCertificateModal,
} from "../modals";

type LinkButtonProps = {
  userId: string;
  userName: string;
  isAdmin: boolean;
  isMe: boolean;
  browserCertificate?: BrowserCertificate | null;
  variant?: "solid" | "outline";
};

export default function LinkCertificateButton(
  props: Readonly<LinkButtonProps>
) {
  const {
    userId, //
    userName,
    isAdmin,
    browserCertificate,
    variant,
  } = props;
  const [show, setShow] = useState(false);
  const open = () => setShow(true);
  const close = () => setShow(false);
  return (
    <>
      <Button variant={variant} type="button" onClick={open}>
        {browserCertificate
          ? "Link browser certificate"
          : "Add custom certificate"}
      </Button>
      {browserCertificate ? (
        <LinkBrowserCertificateModal
          show={show}
          onClose={close}
          userName={userName}
          browserCertificate={browserCertificate}
        />
      ) : (
        <LinkCustomCertificateModal
          show={show}
          onClose={close}
          userId={userId}
          userName={userName}
          isAdmin={isAdmin}
        />
      )}
    </>
  );
}
