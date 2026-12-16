// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { RefObject, useId, useRef, useState } from "react";

import { useDescribedBy } from "../description/context";
import { useField } from "../field/context";
import { useLabelledBy } from "../label/context";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  variant?: "plain";
  ref?: RefObject<HTMLInputElement | null>;
  "data-testid"?: string;
};

export function Input(props: Readonly<InputProps>) {
  const { variant, prefix, ...others } = props;
  const labelledBy = useLabelledBy();
  const describedBy = useDescribedBy();
  const { inputId } = useField();
  const fallbackId = useId();
  const id = props.id ?? inputId ?? fallbackId;
  const innerRef = useRef<HTMLInputElement>(null);
  const [invalid, setInvalid] = useState(false);

  function handleBlur(e: React.FocusEvent<HTMLInputElement>) {
    props.onBlur?.(e);
    const ref = innerRef.current;
    if (ref && !ref.checkValidity()) {
      setInvalid(true);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    props.onChange?.(e);
    if (innerRef.current?.checkValidity()) {
      setInvalid(false);
    }
  }

  return (
    <div
      className={
        variant === "plain"
          ? props.className
          : `data-invalid:text-danger data-invalid:border-danger flex w-full gap-2 rounded bg-neutral-100 text-sm text-gray-600 placeholder:text-gray-400 valid:border-none invalid:border disabled:text-gray-500 dark:bg-white/10 dark:text-white dark:disabled:text-gray-400 ${props.className ?? ""} ${!prefix && "px-2 py-1"}`
      }
      hidden={others.hidden}
    >
      {prefix && !others?.hidden && (
        <span className="rounded bg-gray-200 px-2 text-sm text-gray-500 not-visited:py-1 dark:bg-gray-500 dark:text-gray-200">
          {prefix}{" "}
        </span>
      )}
      <input
        className="grow"
        {...others}
        id={id}
        ref={innerRef}
        onBlur={handleBlur}
        onChange={handleChange}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        data-invalid={invalid || null}
      />
    </div>
  );
}
