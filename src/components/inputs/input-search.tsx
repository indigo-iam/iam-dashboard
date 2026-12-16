// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { useRef, useState } from "react";
import { XCircleIcon } from "@heroicons/react/16/solid";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

import { useToaster } from "../toaster";
import { Input, InputProps } from "./input";

export type InputSearchProps = InputProps & {
  onQueryChange: (filter: string) => void;
  onClear: () => void;
};

export function InputSearch(props: Readonly<InputSearchProps>) {
  const { onQueryChange, onClear, defaultValue, ...others } = props;
  const [value, setValue] = useState(defaultValue ?? "");
  const timeoutRef = useRef<number | null>(null);
  const toast = useToaster();

  async function searchCallback(filter: string) {
    if (filter.length > 1) {
      onQueryChange(filter);
    }
  }

  const clearSearch = () => {
    setValue("");
    onClear();
  };

  const delayedSearch = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = globalThis.window.setTimeout(() => {
      if (value) {
        searchCallback(value.toString()).catch(e =>
          toast.error("Failed to search", e)
        );
      } else {
        onClear();
      }
    }, 150);
  };

  return (
    <div className="flex items-center gap-2 rounded-full border px-2 py-1 outline-blue-600 focus-within:outline">
      <MagnifyingGlassIcon className="size-4 text-gray-400 dark:text-gray-500" />
      <Input
        onKeyUp={() => delayedSearch()}
        placeholder="Type to search..."
        value={value}
        variant="plain"
        className="text-sm outline-hidden placeholder:text-gray-400 dark:text-white"
        onChange={e => setValue(e.currentTarget.value)}
        {...others}
      />
      {value ? (
        <button
          type="button"
          className="text-gray-300 hover:cursor-pointer hover:text-gray-950 dark:text-gray-400 dark:hover:text-gray-500"
          onClick={clearSearch}
          title="Clear search"
        >
          <XCircleIcon className="size-4" />
        </button>
      ) : (
        <div className="size-4" />
      )}
    </div>
  );
}
