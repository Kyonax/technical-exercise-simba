export const API_TIMEOUT_MS = 8000;

export const DEFAULT_RUN_TIMEOUT_MS = 3000;

export const BACKEND_URL =
  (import.meta.env.VITE_BACKEND_URL as string) || "http://localhost:8000";

export const DANGEROUS_TOKENS = [
  "window",
  "document",
  "eval",
  "Function",
  "importScripts",
  "XMLHttpRequest",
  "globalThis",
];
