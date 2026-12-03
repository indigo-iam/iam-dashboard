// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";

import { Notification } from "@/components/toaster";
import { BrowserCertificate, CertLinkRequest } from "@/models/certs";
import { authFetch } from "@/utils/fetch";
import { settings } from "@/config";
import { patchUser } from "./users";

const { IAM_API_URL } = settings;
const SESSION_COOKIE = "JSESSIONID";
const CSRF_COOKIE = "XSRF-TOKEN";
const CSRF_HEADER = "X-XSRF-TOKEN";

export async function getBrowserClientCertificate(): Promise<BrowserCertificate | null> {
  const allHeaders = await headers();
  const encodedCert = allHeaders.get("x-ssl-client-cert");
  let pemEncodedCertificate: string | null = null;
  if (encodedCert) {
    try {
      pemEncodedCertificate = decodeURIComponent(encodedCert);
    } catch {
      pemEncodedCertificate = null;
    }
  }
  const verify = allHeaders.get("x-ssl-client-verify");
  const subjectDn = allHeaders.get("x-ssl-client-s-dn");
  const issuerDn = allHeaders.get("x-ssl-client-i-dn");
  const validTo = allHeaders.get("x-ssl-client-v-end");
  if (
    verify === "SUCCESS" &&
    pemEncodedCertificate &&
    subjectDn &&
    issuerDn &&
    validTo
  ) {
    return { subjectDn, issuerDn, verify, validTo, pemEncodedCertificate };
  }
  return null;
}

export async function sendCertificateLinkRequest(
  request: CertLinkRequest
): Promise<Notification> {
  const url = `${IAM_API_URL}/iam/cert_link_requests`;
  const body = JSON.stringify(request);
  const response = await authFetch(url, {
    method: "POST",
    body,
    headers: {
      "content-type": "application/json",
    },
  });
  if (response.ok) {
    refresh();
    return { type: "success", title: "Request sent" };
  }
  const msg = await response.text();
  return {
    type: "error",
    title: "Cannot send certificate link request",
    description: `Error ${response.status} ${msg}`,
  };
}

export async function addProxyCert(cert: string): Promise<Notification> {
  // admins cannot add proxy for others
  const url = `${IAM_API_URL}/iam/account/me/proxycert`;
  const body = { certificate_chain: cert };
  const response = await authFetch(url, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.ok) {
    refresh();
    return {
      type: "success",
      title: "Proxy certificate successfully added",
    };
  }
  if (response.headers.get("content-type") === "application/json") {
    const { error } = await response.json();
    return {
      type: "error",
      title: "Failed to add proxy certificate",
      description: error ?? "unknown error",
    };
  }
  return {
    type: "error",
    title: "Failed to add proxy certificate",
    description: `Error ${response.status}`,
  };
}

export async function linkBrowserCertificate(): Promise<Notification> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE)?.value;
  if (!sessionCookie) {
    return {
      type: "error",
      title: "Cannot link certificate",
      description:
        "No IAM session found. Present your client certificate and load the " +
        "IAM login page first, then try again.",
    };
  }
  const csrfCookie = cookieStore.get(CSRF_COOKIE)?.value;
  const headers: Record<string, string> = {
    cookie: `${SESSION_COOKIE}=${sessionCookie}; ${CSRF_COOKIE}=${csrfCookie};`,
    "content-type": "application/x-www-form-urlencoded",
  };

  if (csrfCookie) {
    headers[CSRF_HEADER] = csrfCookie;
  }

  const response = await fetch(`${IAM_API_URL}/iam/account-linking/X509`, {
    method: "POST",
    headers,
    body: JSON.stringify({ _csrf: csrfCookie }),
    redirect: "manual",
  });
  if (response.status === 302) {
    refresh();
    return { type: "success", title: "Certificate linked to account" };
  }
  if (response.headers.get("content-type") === "application/json") {
    const { error } = await response.json();
    return {
      type: "error",
      title: "Failed to link certificate",
      description: error ?? `Error ${response.status}`,
    };
  }
  return {
    type: "error",
    title: "Failed to link certificate",
    description: `Error ${response.status}`,
  };
}

export async function linkCertificate(
  userId: string,
  label: string,
  pemEncodedCertificate: string
): Promise<Notification> {
  const response = await patchUser(
    [
      {
        op: "add",
        value: {
          "urn:indigo-dc:scim:schemas:IndigoUser": {
            certificates: [
              {
                label,
                pemEncodedCertificate,
              },
            ],
          },
        },
      },
    ],
    userId
  );
  if (response.ok) {
    refresh();
    return {
      type: "success",
      title: "Certificate linked to account",
    };
  }
  const error = await response.json();
  return {
    type: "error",
    title: "Cannot link certificate to account",
    description: error.detail,
  };
}

export async function deleteAccountLink(
  certificateIssuer: string,
  certificateSubject: string
): Promise<Notification> {
  const searchParams = new URLSearchParams({
    certificateIssuer,
    certificateSubject,
  });
  const url = `${IAM_API_URL}/iam/account-linking/X509?${searchParams.toString()}`;
  const response = await authFetch(url, {
    method: "DELETE",
  });
  if (response.ok) {
    refresh();
    return { type: "success", title: "Certificate unlinked" };
  }
  return {
    type: "error",
    title: await response.text(),
  };
}
