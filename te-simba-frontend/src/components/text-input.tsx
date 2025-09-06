import React from "react";
import { use_form_context } from "../contexts/form-provider";

type TextInputProps = {
  name: string;
  label: string;
  on_event?: (event: string, name: string, value: any) => void;
};

export default function TextInput(props: TextInputProps): React.JSX.Element {
  const { name, label, on_event } = props;
  const { form_state, dispatch_action } = use_form_context();
  const field = form_state[name];

  if (!field || !field.visible) return <></>;

  function _handle_change(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    dispatch_action({ type: "set_value", field: name, value });
    if (on_event) on_event("onChange", name, value);
  }

  return (
    <div className="mb-4 text-left">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-neutral-300 mb-1"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        value={field?.value === null ? "" : String(field?.value)}
        onChange={_handle_change}
        onBlur={() => on_event?.("onBlur", name, field?.value)}
        onFocus={() => on_event?.("onFocus", name, field?.value)}
        disabled={!field.enabled}
        className="cyber-input"
        aria-invalid={field.error ? "true" : "false"}
        aria-describedby={field.error ? `${name}-error` : undefined}
      />
      {field.error ? (
        <p id={`${name}-error`} className="text-xs text-red-400 mt-1">
          {field.error}
        </p>
      ) : null}
    </div>
  );
}
