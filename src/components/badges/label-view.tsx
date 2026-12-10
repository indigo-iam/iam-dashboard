// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { XCircleIcon } from "@heroicons/react/16/solid";
import { Button } from "../buttons";

type LabelProps = {
  name?: string;
  value?: string;
  onClick?: () => void;
};

export default function LabelView(props: Readonly<LabelProps>) {
  const { name, value, onClick } = props;
  return (
    <div className="flex max-w-fit items-center gap-1 rounded-full border bg-gray-100 px-2 py-0.5 text-xs dark:bg-sky-800/30 dark:text-sky-400/80">
      <span className="flex items-center gap-1">
        <b>{name}</b> {value}
      </span>
      {onClick && (
        <Button
          type="button"
          title="Delete attribute"
          onClick={onClick}
          variant="plain"
          className="cursor-pointer"
        >
          <XCircleIcon className="size-4 hover:text-gray-300" />
        </Button>
      )}
    </div>
  );
}
