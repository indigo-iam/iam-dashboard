// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import { AdminModeBanner } from "@/components/banners";

type FooterProps = {
  isAdmin?: boolean;
};

export function Footer(props: Readonly<FooterProps>) {
  const { isAdmin } = props;
  return (
    <footer className="hidden md:block">
      {isAdmin && <AdminModeBanner />}
    </footer>
  );
}
