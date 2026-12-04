// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import ConfirmModal from "@/components/confirm-modal";
import { ModalProps } from "@/components/modal";
import { Notice } from "@/components/notices";
import { useProgressBar } from "@/components/progress-bar";
import { useToaster } from "@/components/toaster";
import { BrowserCertificate } from "@/models/certs";
import { linkBrowserCertificate } from "@/services/certs";

type LinkBrowserCertificateModalProps = ModalProps & {
  userName: string;
  browserCertificate: BrowserCertificate;
};

export function LinkBrowserCertificateModal(
  props: Readonly<LinkBrowserCertificateModalProps>
) {
  const { show, onClose, userName, browserCertificate } = props;
  const { startTransition } = useProgressBar();
  const { toast } = useToaster();
  function close() {
    onClose();
  }

  function submit() {
    startTransition(async () => {
      const res = await linkBrowserCertificate();
      toast(res);
      if (res.type === "success") {
        close();
      }
    });
  }

  return (
    <ConfirmModal
      title="Link browser certificate?"
      show={show}
      onClose={close}
      onConfirm={submit}
      autoclose={false}
    >
      <p className="text-sm">
        The following trusted X.509 certificate was presented when
        authenticating to this IAM instance:
      </p>
      <Notice>
        <div className="flex grow flex-col items-center">
          <div className="text-sm">
            <p>
              <span className="inline-block min-w-18 text-end text-xs font-light text-gray-500 dark:text-gray-300">
                user
              </span>{" "}
              {userName}
            </p>
            <p>
              <span className="inline-block min-w-18 text-end text-xs font-light text-gray-500 dark:text-gray-300">
                subject DN
              </span>{" "}
              {browserCertificate.subjectDn}
            </p>
            <p>
              <span className="inline-block min-w-18 text-end text-xs font-light text-gray-500 dark:text-gray-300">
                issuer DN
              </span>{" "}
              {browserCertificate.issuerDn}
            </p>
            <p>
              <span className="inline-block min-w-18 text-end text-xs font-light text-gray-500 dark:text-gray-300">
                valid until
              </span>{" "}
              {new Date(browserCertificate.validTo).toLocaleDateString()}
            </p>
          </div>
        </div>
      </Notice>
      <p className="text-sm text-gray-700">
        Do you want to link this certificate to your account?
      </p>
    </ConfirmModal>
  );
}
