// SPDX-FileCopyrightText: 2026 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

// Imported first: throws if this module is evaluated in the browser.
import "./guard";
import { settings } from "@/config";

enum LogLevel {
  debug,
  info,
  warn,
  error,
}

function logLevelToString(level: LogLevel) {
  switch (level) {
    case LogLevel.debug:
      return "debug";
    case LogLevel.info:
      return "info";
    case LogLevel.warn:
      return "warn";
    case LogLevel.error:
      return "error";
  }
}

function stringToLogLevel(level: string) {
  switch (level) {
    case "debug":
      return LogLevel.debug;
    case "info":
      return LogLevel.info;
    case "warn":
      return LogLevel.warn;
    case "error":
      return LogLevel.error;
    default:
      return LogLevel.info;
  }
}

const logLevel: LogLevel = stringToLogLevel(settings.IAM_DASHBOARD_LOG_LEVEL);

function timestamp() {
  return new Date().toISOString();
}

function format(level: LogLevel, message: string) {
  return `${timestamp()} ${logLevelToString(level).toUpperCase()} ${message}`;
}

function debug(message: string) {
  if (logLevel <= LogLevel.debug) {
    console.debug(format(LogLevel.debug, message));
  }
}

function info(message: string) {
  if (logLevel <= LogLevel.info) {
    console.log(format(LogLevel.info, message));
  }
}

function warn(message: string) {
  if (logLevel <= LogLevel.warn) {
    console.warn(format(LogLevel.warn, message));
  }
}

function error(message: string) {
  if (logLevel <= LogLevel.error) {
    console.error(format(LogLevel.error, message));
  }
}

export const logger = {
  debug,
  info,
  warn,
  error,
};
