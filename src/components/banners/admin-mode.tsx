// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

export function AdminModeBanner() {
  return (
    <div className="flex items-center justify-center bg-red-600 px-2">
      <p className="content-center text-center text-sm text-white">
        WARNING: Admin Mode enabled. This allows to perform destructive
        operations.
      </p>
    </div>
  );
}
