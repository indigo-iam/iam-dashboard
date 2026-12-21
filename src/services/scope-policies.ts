// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use server";

import { revalidatePath } from "next/cache";

import { authFetch, getItem } from "@/utils/fetch";
import { ScopePolicy, ScopePolicyRequest } from "@/models/scope-policies";
import { settings } from "@/config";
import { logger } from "@/utils/logger";
import { Notification } from "@/components/toaster";

const { IAM_API_URL } = settings;

export async function fetchScopePolicies() {
  const url = `${IAM_API_URL}/iam/scope_policies`;
  return await getItem<ScopePolicy[]>(url);
}

export async function fetchScopePolicy(id: number) {
  const url = `${IAM_API_URL}/iam/scope_policies/${id}`;
  const policy = await getItem<ScopePolicy>(url);
  return { ...policy, scopes: policy.scopes ?? [] };
}

export async function addScopePolicy(
  policy: ScopePolicyRequest
): Promise<Notification> {
  const url = `${IAM_API_URL}/iam/scope_policies`;
  const response = await authFetch(url, {
    body: JSON.stringify(policy),
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
  });
  if (response.ok) {
    revalidatePath("/policies");
    return { type: "success", title: "Scope policy created" };
  }
  const msg = await response.json();
  return {
    type: "error",
    title: "Cannot add scope policy",
    description: `${msg["error"]}`,
  };
}

export async function updateScopePolicy(
  id: number,
  policy: ScopePolicyRequest
): Promise<Notification> {
  const url = `${IAM_API_URL}/iam/scope_policies/${id}`;
  const response = await authFetch(url, {
    body: JSON.stringify({ ...policy, id }),
    method: "PUT",
    headers: {
      "content-type": "application/json",
    },
  });
  if (response.ok) {
    revalidatePath(`/policies/${id}`);
    return { type: "success", title: "Scope policy updated" };
  }
  const msg = await response.text();
  logger.error(msg);
  return {
    type: "error",
    title: "Cannot update scope policy",
    description: `Error ${response.status} ${msg}`,
  };
}

export async function deleteScopePolicy(id: number): Promise<Notification> {
  const url = `${IAM_API_URL}/iam/scope_policies/${id}`;
  const response = await authFetch(url, { method: "DELETE" });
  if (response.ok) {
    revalidatePath("/policies");
    return { type: "success", title: "Scope policy deleted" };
  }
  const msg = await response.text();
  return {
    type: "error",
    title: "Cannot delete scope policy",
    description: `Error ${response.status} ${msg}`,
  };
}
