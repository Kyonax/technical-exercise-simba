import React from "react";
import { use_form_context } from "../contexts/form-provider";

type SubmitButtonProps = {
  label?: string;
  rule_engine_api: {
    run_rules: (event: string, field: string | null, extra?: any) => void;
  };
};

export default function SubmitButton(
  props: SubmitButtonProps,
): React.JSX.Element {
  const { label = "Submit", rule_engine_api } = props;
  const { get_snapshot } = use_form_context();

  function _handle_click() {
    const snapshot = get_snapshot();
    rule_engine_api.run_rules("onClick", null, { payload: snapshot });
  }

  return (
    <div className="mt-4">
      <button onClick={_handle_click} className="cyber-btn" type="button">
        {label}
      </button>
    </div>
  );
}
