// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import NextLink from "next/link";
import { useProgressBar } from "../progress-bar";

type LinkProps = {
  href: string;
  className?: string;
  title?: string;
  children: React.ReactNode;
  variant?: "plain";
} & { [key: `data-${string}`]: unknown };

export default function Link(props: Readonly<LinkProps>) {
  const { startProgressBar } = useProgressBar();
  const { href, className, variant, title, children, ...others } = props;
  const outerClassName = className ? ` ${className}` : "";

  function handleClick(event: React.MouseEvent) {
    // Do not show progressBar while opening link in a new tab
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.button !== 0
    ) {
      return;
    }
    startProgressBar(href);
  }

  return (
    <NextLink
      href={href}
      className={
        variant === "plain"
          ? outerClassName
          : outerClassName +
            " max-w-fit text-base font-semibold text-gray-950 decoration-1 underline-offset-3 hover:text-blue-600 hover:underline dark:text-gray-100"
      }
      title={title}
      onClick={handleClick}
      {...others}
    >
      {children}
    </NextLink>
  );
}
