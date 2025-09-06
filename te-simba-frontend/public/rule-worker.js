/**
    .___   /\                        __
  __| _/___)/   __  _  _____________|  | __ ___________
 / __ |\__  \   \ \/ \/ /  _ \_  __ \  |/ // __ \_  __ \
/ /_/ | / __ \_  \     (  <_> )  | \/    <\  ___/|  | \/
\____ |(____  /   \/\_/ \____/|__|  |__|_ \\___  >__|
     \/     \/                           \/    \/

public/rule-worker.js
- [x] Lightweight worker runtime for rule execution
- [x] Exposes a minimal API (get, set_value, set_error, set_enabled, set_visible)
- [x] Forwards http requests to main thread (request_http)
- [x] Guards against dangerous globals and disallowed tokens

Author: Cristian D. Moreno - Kyonax
Contact: kyonax.corp@gmail.com
*/

/* Shadow dangerous globals */
self.window = undefined;
self.document = undefined;
self.importScripts = undefined;
self.XMLHttpRequest = undefined;
self.globalThis = undefined;

/* runtime slots */
let _rule_fn = null;
let _rule_id = null;
let _rule_order = 1000;
let _run_timeout_ms = 3000;
const _pending_http = new Map();

/* helper to post message */
function _post(kind, payload) {
  self.postMessage({ kind: kind, payload: payload });
}

/* API exposed to compiled rule functions */
const API = {
  get: function (field) {
    try {
      return _last_snapshot && _last_snapshot[field]
        ? _last_snapshot[field].value
        : null;
    } catch (e) {
      return null;
    }
  },
  set_value: function (field, value) {
    _effects.push({ type: "set_value", field: field, value: value });
  },
  set_error: function (field, error) {
    _effects.push({ type: "set_error", field: field, value: error });
  },
  set_enabled: function (field, enabled) {
    _effects.push({ type: "set_enabled", field: field, value: enabled });
  },
  set_visible: function (field, visible) {
    _effects.push({ type: "set_visible", field: field, value: visible });
  },
  request_http: function (url, options) {
    const request_id = Math.random().toString(36).slice(2);
    return new Promise(function (resolve) {
      _pending_http.set(request_id, resolve);
      _post("http_request", {
        request_id: request_id,
        url: url,
        options: options,
      });
    });
  },
  log: function () {
    const args = Array.prototype.slice.call(arguments || []);
    _post("log", { args: args });
  },
};

/* helpers placeholder (in worker can expand later) */
const helpers = {};

/* last snapshot & effects per run */
let _last_snapshot = {};
let _effects = [];

/**
 * _compile_rule
 * Compile the rule source code into a callable function.
 * Simple token blacklist is applied (forbidden tokens will throw).
 * @param {string} code - rule body
 * @throws Error on forbidden tokens or compilation failure
 */
function _compile_rule(code) {
  const forbidden = [
    "fetch",
    "eval",
    "Function",
    "importScripts",
    "XMLHttpRequest",
    "document",
    "window",
    "globalThis",
  ];
  for (let t = 0; t < forbidden.length; t += 1) {
    if (code.indexOf(forbidden[t]) !== -1) {
      throw new Error(
        "Ø :: RULE_CODE_CONTAINS_FORBIDDEN_TOKEN:" +
          String(forbidden[t]).toUpperCase(),
      );
    }
  }
  // compile with Function to avoid exposing worker scope
  // eslint-disable-next-line no-new-func
  _rule_fn = new Function("API", "helpers", "ctx", '"use strict";' + code);
}

/* handle incoming messages */
self.onmessage = function (ev) {
  const msg = ev.data || {};
  const kind = msg.kind;
  const payload = msg.payload || {};
  if (kind === "init") {
    _rule_id = payload.rule_id;
    _rule_order = payload.order || 1000;
    _run_timeout_ms = payload.run_timeout_ms || _run_timeout_ms;
    try {
      _compile_rule(payload.code || "");
      _post("inited", { rule_id: _rule_id });
    } catch (err) {
      _post("error", { error: String(err).toUpperCase(), rule_id: _rule_id });
    }
    return;
  }
  if (kind === "run") {
    const run_id = payload.run_id;
    _last_snapshot = payload.snapshot || {};
    _effects = [];
    let timed_out = false;
    if (!_rule_fn) {
      _post("effects", {
        run_id: run_id,
        effects: [],
        rule_id: _rule_id,
        order: _rule_order,
      });
      return;
    }
    (async function () {
      try {
        const result = await Promise.race([
          (async function () {
            return await _rule_fn(API, helpers, payload.context || {});
          })(),
          new Promise(function (_, reject) {
            setTimeout(function () {
              timed_out = true;
              reject(new Error("Ø :: RULE_RUN_TIMEOUT"));
            }, _run_timeout_ms);
          }),
        ]);
        if (Array.isArray(result)) {
          _effects = _effects.concat(result);
        }
        _post("effects", {
          run_id: run_id,
          effects: _effects,
          rule_id: _rule_id,
          order: _rule_order,
        });
      } catch (err) {
        _post("error", {
          run_id: run_id,
          error: String(err).toUpperCase(),
          rule_id: _rule_id,
        });
      } finally {
        if (timed_out) {
          _post("timeout", { run_id: run_id, rule_id: _rule_id });
        }
      }
    })();
    return;
  }
  if (kind === "http_response") {
    const request_id = payload.request_id;
    const response = payload.response;
    const resolver = _pending_http.get(request_id);
    if (resolver) {
      resolver(response);
      _pending_http.delete(request_id);
    }
  }
};
