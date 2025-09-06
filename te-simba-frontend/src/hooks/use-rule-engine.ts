/**
___________ _______    ________.___ _______  ___________
\_   _____/ \      \  /  _____/|   |\      \ \_   _____/
 |    __)_  /   |   \/   \  ___|   |/   |   \ |    __)_
 |        \/    |    \    \_\  \   /    |    \|        \
/_______  /\____|__  /\______  /___\____|__  /_______  /
        \/         \/        \/            \/        \

use-rule-engine.ts
- [x] Manages rule workers lifecycle: load, reload, terminate
- [x] Runs rules for events and routes worker HTTP requests through main thread
- [x] Simple blacklist validation to avoid dangerous tokens
- [x] Exposes: compile_rules, run_rules, fetch_and_compile

Author: Cristian D. Moreno - Kyonax
Contact: kyonax.corp@gmail.com
*/

import { useEffect, useRef } from "react";
import type { RuleRecord, Effect, FormState } from "../types";
import {
  API_TIMEOUT_MS,
  DEFAULT_RUN_TIMEOUT_MS,
  DANGEROUS_TOKENS,
  BACKEND_URL,
} from "../constants/Data";

import {
  RULE_CODE_BLACKLISTED_TOKENS,
  FAILED_FETCH_RULES,
} from "../constants/Error";

/**
 * create_rule_engine constructs engine controlling workers.
 * @param params - { backend_url, form_id, get_snapshot, apply_effects }
 * @returns object with compile_rules, run_rules, fetch_and_compile
 */
export default function create_rule_engine(params: {
  backend_url: string;
  form_id: string;
  get_snapshot: () => FormState;
  apply_effects: (effects: Effect[]) => void;
}) {
  const { backend_url, form_id, get_snapshot, apply_effects } = params;

  const workers_ref = useRef<Map<number, Worker>>(new Map());
  const rules_ref = useRef<Map<number, RuleRecord>>(new Map());
  const seq_ref = useRef(0);

  /**
   * _validate_code
   * Quick blacklist scan for dangerous tokens.
   * @param code string - rule source code
   * @returns boolean - true if code passed the scan
   */
  function _validate_code(code: string): boolean {
    if (!code) {
      return false;
    }
    const lowered = code;
    for (const token of DANGEROUS_TOKENS) {
      const re = new RegExp("\\b" + token + "\\b", "i");
      if (re.test(lowered)) {
        return false;
      }
    }
    return true;
  }

  /**
   * _create_worker
   * Instantiate a Worker and initialize it with the rule payload.
   * Throws error when rule code contains blacklisted tokens.
   * @param rule RuleRecord
   * @returns Worker
   */
  function _create_worker(rule: RuleRecord): Worker {
    if (!_validate_code(rule.code)) {
      throw new Error(RULE_CODE_BLACKLISTED_TOKENS);
    }
    const worker = new Worker("/rule-worker.js");
    worker.onmessage = function (ev: MessageEvent) {
      const msg = ev.data || {};
      const kind = msg.kind;
      const payload = msg.payload;
      if (kind === "inited") {
        console.log(`Ø :: WORKER INITED RULE_ID=${String(payload?.rule_id)}`);
      } else if (kind === "effects") {
        const effects = payload.effects || [];
        apply_effects(effects);
      } else if (kind === "http_request") {
        _handle_worker_http_request(worker, payload);
      } else if (kind === "log") {
        console.log("Ø :: WORKER LOG", payload);
      } else if (kind === "error") {
        console.error(
          "Ø :: WORKER ERROR",
          String(payload?.error).toUpperCase(),
          payload,
        );
      } else if (kind === "timeout") {
        console.warn("Ø :: WORKER TIMEOUT", payload);
      }
    };

    worker.postMessage({
      kind: "init",
      payload: {
        rule_id: rule.id,
        code: rule.code,
        order: rule.order || 1000,
        run_timeout_ms: DEFAULT_RUN_TIMEOUT_MS,
      },
    });
    return worker;
  }

  /**
   * _handle_worker_http_request
   * Performs an HTTP request on behalf of a worker while enforcing a whitelist:
   * - Relative paths ("/...") are allowed and rewritten to backend_url
   * - Absolute requests must start with backend_url
   *
   * @param worker Worker - the requesting worker
   * @param request any - { request_id, url, options }
   */
  async function _handle_worker_http_request(worker: Worker, request: any) {
    const request_id = request.request_id;
    let url = request.url;
    const options = request.options || {};
    try {
      if (url.startsWith("/")) {
        url = backend_url.replace(/\/$/, "") + url;
      }
      if (!url.startsWith(backend_url)) {
        worker.postMessage({
          kind: "http_response",
          payload: {
            request_id: request_id,
            response: { status: 403, text: "Ø :: FORBIDDEN" },
          },
        });
        return;
      }
      const resp = await fetch(url, options);
      const text = await resp.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch (e) {
        json = null;
      }
      worker.postMessage({
        kind: "http_response",
        payload: {
          request_id: request_id,
          response: { status: resp.status, json: json, text: text },
        },
      });
    } catch (err) {
      worker.postMessage({
        kind: "http_response",
        payload: {
          request_id: request_id,
          response: { status: 500, text: `Ø :: ${String(err).toUpperCase()}` },
        },
      });
    }
  }

  /**
   * compile_rules
   * Create/replace/terminate workers to match provided rules.
   * Only rules with changed `updated_at` are recompiled.
   * @param rules RuleRecord[] - list of rules to compile into workers
   */
  async function compile_rules(rules: RuleRecord[]): Promise<void> {
    const existing_workers = workers_ref.current;
    const new_map = new Map<number, RuleRecord>();
    for (const r of rules) {
      new_map.set(r.id, r);
    }

    // terminate removed workers
    for (const [rid, w] of existing_workers.entries()) {
      if (!new_map.has(rid)) {
        try {
          w.terminate();
        } catch (e) {
          // ignore termination errors
        }
        existing_workers.delete(rid);
        rules_ref.current.delete(rid);
      }
    }

    // create or reload changed workers
    for (const r of rules) {
      const prev = rules_ref.current.get(r.id);
      if (!prev || prev.updated_at !== r.updated_at) {
        // replace worker if exists
        if (existing_workers.has(r.id)) {
          try {
            const oldw = existing_workers.get(r.id);
            if (oldw) {
              oldw.terminate();
            }
          } catch (e) {
            // ignore
          }
          existing_workers.delete(r.id);
        }
        try {
          const worker = _create_worker(r);
          existing_workers.set(r.id, worker);
          rules_ref.current.set(r.id, r);
        } catch (err) {
          console.error("Ø :: COMPILE_RULES ERROR", String(err).toUpperCase());
        }
      } else {
        // keep as is
        rules_ref.current.set(r.id, r);
      }
    }
  }

  /**
   * run_rules
   * Locate enabled rules matching the event/field and post `run` to each worker.
   * This function does not await rule completion (preserves async semantics).
   *
   * @param event string - event name (e.g. "onChange")
   * @param field string | null - field name targeted or null
   * @param extra any - optional context passed to the rule runtime
   */
  function run_rules(event: string, field: string | null, extra?: any): void {
    const snapshot = get_snapshot();
    const runs: Array<Promise<void>> = [];
    for (const rule of rules_ref.current.values()) {
      if (!rule.enabled) {
        continue;
      }
      const matches_event = rule.event === event;
      const matches_field = !rule.field || rule.field === field;
      if (matches_event && matches_field) {
        const worker = workers_ref.current.get(rule.id);
        if (!worker) {
          continue;
        }
        const run_id = `${rule.id}-${Date.now()}-${seq_ref.current++}`;
        const payload = {
          run_id: run_id,
          snapshot: snapshot,
          context: { event: event, field: field, extra: extra },
        };
        const p = new Promise<void>((resolve) => {
          const once_handler = function (ev: MessageEvent) {
            const msg = ev.data || {};
            if (
              msg.kind === "effects" &&
              msg.payload &&
              msg.payload.run_id === run_id
            ) {
              resolve();
            } else if (
              (msg.kind === "timeout" || msg.kind === "error") &&
              msg.payload &&
              msg.payload.run_id === run_id
            ) {
              resolve();
            }
          };
          worker.addEventListener("message", once_handler, { once: true });
          try {
            worker.postMessage({ kind: "run", payload: payload });
          } catch (err) {
            resolve();
          }
          setTimeout(() => {
            resolve();
          }, API_TIMEOUT_MS);
        });
        runs.push(p);
      }
    }
    // not awaiting runs intentionally
  }

  /**
   * fetch_and_compile
   * Fetch rules from backend API and compile them.
   * If fetch fails, an error is logged and compilation is skipped.
   */
  async function fetch_and_compile(): Promise<void> {
    try {
      const resp = await fetch(`${BACKEND_URL}/api/rules/${form_id}`);
      if (!resp.ok) {
        throw new Error(FAILED_FETCH_RULES);
      }
      const rules = (await resp.json()) as RuleRecord[];
      await compile_rules(rules);
    } catch (err) {
      console.error("Ø :: FETCH_AND_COMPILE ERROR", String(err).toUpperCase());
    }
  }

  useEffect(() => {
    void fetch_and_compile();
    console.log("Ø :: RULE ENGINE INIT");
  }, []);

  return { compile_rules, run_rules, fetch_and_compile };
}
