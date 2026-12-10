// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { useEffect, useRef } from "react";

export function SignInButton() {
  const submittedRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (submittedRef.current) {
      return;
    }
    submittedRef.current = true;
    buttonRef.current?.click();
  }, []);
  return <button id="signin-button" ref={buttonRef} type="submit" hidden />;
}
