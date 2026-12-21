// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

// The logger is a server-side utility: "use client" components must use
// console.* directly.

if (typeof window !== "undefined") {
  throw new ReferenceError("logger can only be used on the server side");
}
