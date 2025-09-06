/**
 _________________.___.__________________    _________
 \__    ___/\__  |   |\______   \_____  \  /   _____/
   |    |    /   |   | |     ___//   |   \ \_____  \
   |    |    \____   | |    |   /    |    \/        \
   |____|    / ______| |____|   \_______  /_______  /
             \/                         \/        \/

 Frontend shared TypeScript types.

 Author: Cristian D. Moreno - Kyonax
 Contact: kyonax.corp@gmail.com
*/

/**
 * Allowed rule event names coming from the backend
 */
export type RuleEvent = "onChange" | "onBlur" | "onFocus" | "onClick" | string;

/**
 * UI state for a single form field.
 * - value: current value shown in the UI (string | boolean | null)
 * - error: validation error message or null
 * - enabled: whether the field is interactive
 * - visible: whether the field is rendered/visible
 */
export type FieldState = {
  value: string | boolean | null;
  error: string | null;
  enabled: boolean;
  visible: boolean;
};

/**
 * Map of field name -> FieldState.
 * Values may be undefined for fields not yet
 * registered/initialized.
 */
export type FormState = {
  [fieldName: string]: FieldState | undefined;
};

/**
 * Rule metadata as received from the backend API.
 * - Required: id, form_id, event, code, enabled, order
 * - Optional: field (may be null), updated_at (ISO-8601 string)
 */
export type RuleRecord = {
  id: number;
  form_id: string;
  event: RuleEvent;
  field: string | null;
  code: string;
  enabled: boolean;
  order: number;
  updated_at?: string;
};

/**
 * Effect produced by running a rule.
 * Discriminated union — narrow `type` to get correct `value` in editors.
 * Variants:
 *  - "set_value"   => value: string | boolean | null
 *  - "set_error"   => value: string | null
 *  - "set_enabled" => value: boolean
 *  - "set_visible" => value: boolean
 */
export type Effect =
  | { type: "set_value"; field: string; value: string | boolean | null }
  | { type: "set_error"; field: string; value: string | null }
  | { type: "set_enabled"; field: string; value: boolean }
  | { type: "set_visible"; field: string; value: boolean };
