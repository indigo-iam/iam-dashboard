// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use server";

import { settings } from "@/config";
import { authFetch } from "@/utils/fetch";
import { logger } from "@/utils/logger";

const { IAM_API_URL } = settings;

export async function getLoginServiceVersion(): Promise<string> {
  const url = `${IAM_API_URL}/actuator/info`;
  const response = await authFetch(url);
  if (response.ok) {
    const payload = await response.json();
    if (payload.build?.version) {
      return payload.build.version;
    }
    logger.warn("Cannot find 'version' from '/actuator/info'");
  } else {
    logger.error(
      `failed to fetch '/actuator/info' with status ${response.status}`
    );
  }
  return "unknown";
}
