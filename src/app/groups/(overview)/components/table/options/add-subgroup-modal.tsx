// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { Button } from "@/components/buttons";
import { Form } from "@/components/form";
import { Description } from "@/components/description";
import { Field } from "@/components/field";
import { Label } from "@/components/label";
import { Input } from "@/components/inputs";
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalProps,
} from "@/components/modal";
import { useToaster } from "@/components/toaster";
import { addSubgroup } from "@/services/groups";

interface AddSubgroupModalProps extends ModalProps {
  rootGroupId: string;
  rootGroupName: string;
  onAdded?: () => void;
}
export default function AddSubgroupModal(
  props: Readonly<AddSubgroupModalProps>
) {
  const { rootGroupId, rootGroupName, onAdded, ...modalProps } = props;
  const { toast } = useToaster();

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get("name") as string;

    const res = await addSubgroup(name, rootGroupId, rootGroupName);
    toast(res);
    onAdded?.();
    modalProps.onClose();
  }

  return (
    <Modal {...modalProps}>
      <ModalHeader>New subgroup</ModalHeader>
      <Form id="add-subgroup-form" onSubmit={submit}>
        <ModalBody>
          <p>
            Add a subgroup to group <b>{rootGroupName}</b>:
          </p>
          <Field>
            <Label>Subgroup name</Label>
            <Input
              title="Name"
              type="text"
              name="name"
              prefix={rootGroupName + "/"}
              placeholder="Insert group name..."
              autoComplete="off"
              required
            />
            <Description>
              Members of this group will also be member of the parent group.
            </Description>
          </Field>
        </ModalBody>
        <ModalFooter>
          <Button variant="underline" type="reset" onClick={modalProps.onClose}>
            Cancel
          </Button>
          <Button type="submit">Add Subgroup</Button>
        </ModalFooter>
      </Form>
    </Modal>
  );
}
