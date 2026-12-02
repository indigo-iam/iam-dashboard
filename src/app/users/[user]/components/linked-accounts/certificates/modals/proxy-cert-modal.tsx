// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { Button } from "@/components/buttons";
import { Form } from "@/components/form";
import { Field } from "@/components/field";
import { Label } from "@/components/label";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalProps,
} from "@/components/modal";
import { Input } from "@/components/inputs";
import { Textarea } from "@/components/textarea";
import { useProgressBar } from "@/components/progress-bar";
import { addProxyCert } from "@/services/certs";
import { useToaster } from "@/components/toaster";

type LinkProxyCertificateModalProps = ModalProps & {
  userName: string;
};

export function LinkProxyCertificateModal(
  props: Readonly<LinkProxyCertificateModalProps>
) {
  const { show, onClose, userName } = props;
  const { startTransition } = useProgressBar();
  const { toast } = useToaster();

  function close() {
    onClose();
  }

  function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const proxy = formData.get("proxy-cert") as string;
    startTransition(async () => {
      const res = await addProxyCert(proxy);
      toast(res);
      if (res?.type === "success") {
        onClose();
      }
    });
  }

  return (
    <Modal show={show} onClose={close}>
      <ModalHeader>Add managed X.509 proxy certificate?</ModalHeader>
      <Form onSubmit={submit}>
        <ModalBody>
          <p className="text-sm">
            Add a managed proxy certificate to allows applications to download a
            fresh X.509 proxy for you via INDIGO IAM&apos;s API.
          </p>
          <Field>
            <Label>User</Label>
            <Input defaultValue={userName} disabled />
          </Field>
          <Field>
            <Label>Proxy certificate</Label>
            <Textarea
              name="proxy-cert"
              placeholder="Private key/public cert PEM here..."
              required
              rows={8}
            />
          </Field>
        </ModalBody>
        <ModalFooter>
          <Button variant="underline" type="reset" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">Confirm</Button>
        </ModalFooter>
      </Form>
    </Modal>
  );
}
