import React, { useEffect, useMemo, useState } from "react";
import FormProvider, { use_form_context } from "./contexts/form-provider";
import create_rule_engine from "./hooks/use-rule-engine";
import TextInput from "./components/text-input";
import DateInput from "./components/date-input";
import CheckboxInput from "./components/checkbox-input";
import SubmitButton from "./components/submit-button";
import { BACKEND_URL } from "./constants/Data";
import type { RuleRecord } from "./types";

import "./App.css";

/**
 * PersonFormInner
 *
 * Wires the rule engine to the form context and inputs.
 *
 * Key points:
 * - RULE SOURCE: Rules are fetched from `${BACKEND_URL}/api/rules/person`.
 * - If the backend returns an empty array (no rules), the engine will have no rules
 *   and the form behaves as a plain form (no rule-driven effects).
 * - The fetched rules are passed to `rule_engine.compile_rules(...)`.
 *
 * Rule engine contract (used here):
 * - create_rule_engine({ backend_url, form_id, get_snapshot, apply_effects })
 *   returns an object with:
 *     - compile_rules(rules: RuleRecord[]): Promise<void>
 *     - run_rules(event: string, field: string | null, extra?: any): void
 *     - fetch_and_compile(): Promise<void>  (engine-level fetch; not used here)
 *
 * Returns:
 *   React.JSX.Element
 */
function PersonFormInner(): React.JSX.Element {
  const { get_snapshot, apply_effects } = use_form_context();
  const [backend_rules, set_backend_rules] = useState<RuleRecord[]>([]);

  const rule_engine = useMemo(
    () =>
      create_rule_engine({
        backend_url: BACKEND_URL,
        form_id: "person",
        get_snapshot,
        apply_effects,
      }),
    [get_snapshot, apply_effects],
  );

  useEffect(() => {
    /**
     * fetch_rules
     *
     * Fetch rules for the "person" form from the backend and compile them.
     * - On success: store rules in state and compile them into workers.
     * - On failure: log an uppercase Ø :: error (consistent with app logs).
     *
     * Note: We intentionally do NOT fall back to frontend fixtures. If backend
     * returns [] or errors, the form will operate without rules.
     */
    async function fetch_rules() {
      try {
        const resp = await fetch(`${BACKEND_URL}/api/rules/person`);
        if (!resp.ok) throw new Error("Failed fetching backend rules");

        const json_data = await resp.json();

        // Map backend fixture to RuleRecord[]
        const rules: RuleRecord[] = json_data.map((r: any) => ({
          id: r.pk,
          form_id: r.fields.form_id,
          event: r.fields.event,
          field: r.fields.field,
          code: r.fields.code,
          enabled: r.fields.enabled,
          order: r.fields.order,
          updated_at: r.fields.updated_at,
        }));

        set_backend_rules(rules);
        void rule_engine.compile_rules(rules);
      } catch (err) {
        // console.error("Ø :: FETCH_BACKEND_RULES_ERROR", err);
      }
    }
    void fetch_rules();
  }, [rule_engine]);

  /**
   * _on_event
   *
   * Generic bridge between inputs and the rule engine.
   *
   * Params:
   * - event (string): event name (e.g. "onChange")
   * - name  (string): field name (as used in FormState and rules)
   * - value (any)   : new value produced by the input (string|boolean|null...)
   *
   * Behavior:
   * - Calls `rule_engine.run_rules(event, name, { value })`.
   * - The `ctx` object (here `{ value }`) is available to rules during execution.
   */
  function _on_event(event: string, name: string, value: any) {
    void rule_engine.run_rules(event, name, { value });
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl mb-4">
        <strong>PERSON FORM</strong>
      </h1>

      <TextInput name="name" label="Name" on_event={_on_event} />
      <TextInput name="last_name" label="Last Name" on_event={_on_event} />
      <TextInput
        name="complete_name"
        label="Complete Name"
        on_event={_on_event}
      />
      <TextInput name="document" label="Document" on_event={_on_event} />
      <DateInput name="birth_date" label="Birth Date" on_event={_on_event} />
      <TextInput name="age" label="Age" on_event={_on_event} />
      <TextInput name="email" label="Email" on_event={_on_event} />
      <TextInput name="phone" label="Phone" on_event={_on_event} />
      <CheckboxInput name="married" label="Married" on_event={_on_event} />
      <TextInput name="spouse_name" label="Spouse Name" on_event={_on_event} />

      <SubmitButton rule_engine_api={rule_engine} />
    </div>
  );
}

export default function App(): React.JSX.Element {
  return (
    <FormProvider>
      <PersonFormInner />
    </FormProvider>
  );
}
