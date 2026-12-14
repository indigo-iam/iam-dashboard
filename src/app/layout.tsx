// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import { getSession, isUserAdmin } from "@/auth";
import { Header } from "@/app/components/header";
import { Footer } from "@/app/components/footer";
import { Sidebar } from "@/app/components/sidebar";
import { ToasterProvider } from "@/components/toaster";
import { LoadingProvider } from "@/components/loading";
import { ProgressBarProvider } from "@/components/progress-bar";
import "@/styles/app.css";

export const metadata: Metadata = {
  title: "INDIGO IAM",
  description: "INDIGO Identity Access Management",
};

export const viewport: Viewport = {
  themeColor: "bg-sky-900",
};

const font = Inter();
const className = `${font.className} h-full`;

type RootLayoutProps = {
  children: React.ReactNode;
};

export default async function RootLayout(props: Readonly<RootLayoutProps>) {
  const { children } = props;
  const session = await getSession();
  if (!session) {
    return (
      <html lang="en">
        <body className={className}>
          <main>{children}</main>
        </body>
      </html>
    );
  }
  const hasRoleAdmin = session?.session.hasRoleAdmin;
  // avoid to check user's token if they are not logged in yet
  const isAdmin = hasRoleAdmin ? await isUserAdmin() : false;
  return (
    <html lang="en" className="h-full">
      <body className={className}>
        {/*id="app" is the node that Modal sets `inert` on while a dialog is open*/}
        <div id="app" className="flex h-full flex-col">
          <LoadingProvider>
            <ProgressBarProvider>
              <ToasterProvider>
                <Header hasRoleAdmin={hasRoleAdmin} isAdmin={isAdmin} />
                <div className="flex flex-1 overflow-y-auto">
                  <Sidebar hasRoleAdmin={hasRoleAdmin} isAdmin={isAdmin} />
                  <main className="w-full">{children}</main>
                </div>
                <Footer isAdmin={isAdmin} />
              </ToasterProvider>
            </ProgressBarProvider>
          </LoadingProvider>
        </div>
      </body>
    </html>
  );
}
