import React from "react";
import { use_form_context } from "../contexts/form-provider";

type CheckboxInputProps = {
  name: string;
  label: string;
  on_event?: (event: string, name: string, value: any) => void;
};

export default function CheckboxInput(
  props: CheckboxInputProps,
): React.JSX.Element {
  const { name, label, on_event } = props;
  const { form_state, dispatch_action } = use_form_context();
  const field = form_state[name];

  if (!field || !field.visible) return <></>;

  function _handle_change(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.checked;
    dispatch_action({ type: "set_value", field: name, value });
    if (on_event) on_event("onChange", name, value);
  }

  return (
    <div className="mb-4 flex items-center text-left">
      <input
        id={name}
        name={name}
        type="checkbox"
        checked={Boolean(field.value)}
        onChange={_handle_change}
        disabled={!field.enabled}
        className="mr-2 h-4 w-4 rounded border-[var(--clr-border-100)] bg-transparent"
      />
      <label htmlFor={name} className="text-sm text-neutral-200">
        {label}
      </label>
    </div>
  );
}
