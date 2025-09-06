import React, { createContext, useContext, useReducer, useRef } from "react";
import type { FormState, FieldState, Effect } from "../types";

type Action =
  | { type: "set_value"; field: string; value: any }
  | { type: "set_error"; field: string; error: string | null }
  | { type: "set_enabled"; field: string; enabled: boolean }
  | { type: "set_visible"; field: string; visible: boolean }
  | { type: "bulk_update"; updates: Partial<FormState> };

type FormProviderProps = {
  children: React.ReactNode;
};

/**
 * initial_form_state
 *
 * Returns the initial FormState for the "person" form.
 * - Fields that are intentionally disabled by default: `complete_name`,
 *   `age`, `spouse_name`. `married` defaults to `false`.
 *
 * @returns {FormState} initial form state object
 */
function initial_form_state(): FormState {
  const _empty: FieldState = {
    value: null,
    error: null,
    enabled: true,
    visible: true,
  };
  return {
    name: { ..._empty },
    last_name: { ..._empty },
    complete_name: { ..._empty, enabled: false },
    document: { ..._empty },
    birth_date: { ..._empty },
    age: { ..._empty, enabled: false },
    email: { ..._empty },
    phone: { ..._empty },
    married: { ..._empty, value: false },
    spouse_name: { ..._empty, enabled: false },
  };
}

/**
 * reducer
 *
 * Applies an Action to the current FormState and returns a new state.
 * - If a field is not present, a default FieldState is created for that field.
 *
 * Actions:
 * - set_value: updates the `value` of a field
 * - set_error: updates the `error` of a field
 * - set_enabled: sets `enabled` flag
 * - set_visible: sets `visible` flag
 * - bulk_update: merges partial FormState into current state
 *
 * @param {FormState} state - current form state
 * @param {Action} action - action to apply
 * @returns {FormState} next state
 */
function reducer(state: FormState, action: Action): FormState {
  switch (action.type) {
    case "set_value": {
      const existing = state[action.field] || {
        value: null,
        error: null,
        enabled: true,
        visible: true,
      };
      return { ...state, [action.field]: { ...existing, value: action.value } };
    }
    case "set_error": {
      const existing = state[action.field] || {
        value: null,
        error: null,
        enabled: true,
        visible: true,
      };
      return { ...state, [action.field]: { ...existing, error: action.error } };
    }
    case "set_enabled": {
      const existing = state[action.field] || {
        value: null,
        error: null,
        enabled: true,
        visible: true,
      };
      return {
        ...state,
        [action.field]: { ...existing, enabled: action.enabled },
      };
    }
    case "set_visible": {
      const existing = state[action.field] || {
        value: null,
        error: null,
        enabled: true,
        visible: true,
      };
      return {
        ...state,
        [action.field]: { ...existing, visible: action.visible },
      };
    }
    case "bulk_update": {
      return { ...state, ...action.updates };
    }
    default:
      return state;
  }
}

/**
 * FormContextValue
 *
 * Public API exposed to consumers via use_form_context:
 * - form_state: current FormState
 * - dispatch_action(action): dispatch a single Action
 * - apply_effects(effects): convenience to apply a batch of Effect objects
 * - get_snapshot(): stable snapshot of current state (read-only)
 */
export type FormContextValue = {
  form_state: FormState;
  dispatch_action: (action: Action) => void;
  apply_effects: (effects: Effect[]) => void;
  get_snapshot: () => FormState;
};

const _default_value: FormContextValue = {
  form_state: initial_form_state(),
  dispatch_action: () => undefined,
  apply_effects: () => undefined,
  get_snapshot: () => initial_form_state(),
};

const FormContext = createContext<FormContextValue>(_default_value);

/**
 * FormProvider
 *
 * Wrap components and provide form context.
 *
 * Behavior notes:
 * - Maintains a ref (`form_state_ref`) to return a stable snapshot via get_snapshot.
 * - apply_effects will dispatch reducer actions for each Effect item.
 *   - For `set_enabled` and `set_visible`, values are coerced to boolean.
 *
 * @param {FormProviderProps} props - provider props containing children
 * @returns {React.JSX.Element} provider wrapping children
 */
export default function FormProvider(
  props: FormProviderProps,
): React.JSX.Element {
  const [form_state, dispatch] = useReducer(reducer, initial_form_state());
  const form_state_ref = useRef<FormState>(form_state);
  form_state_ref.current = form_state;

  /**
   * dispatch_action
   * Thin wrapper over reducer dispatch, exposed in context.
   *
   * @param {Action} action - action to dispatch
   */
  function dispatch_action(action: Action): void {
    dispatch(action);
  }

  /**
   * apply_effects
   *
   * Translate Effect[] into reducer actions and apply them sequentially.
   * - Expected Effect types: set_value, set_error, set_enabled, set_visible
   *
   * @param {Effect[]} effects - array of effects produced by rule engine
   */
  function apply_effects(effects: Effect[]): void {
    for (const eff of effects) {
      switch (eff.type) {
        case "set_value":
          dispatch({ type: "set_value", field: eff.field, value: eff.value });
          break;
        case "set_error":
          dispatch({ type: "set_error", field: eff.field, error: eff.value });
          break;
        case "set_enabled":
          dispatch({
            type: "set_enabled",
            field: eff.field,
            enabled: Boolean(eff.value),
          });
          break;
        case "set_visible":
          dispatch({
            type: "set_visible",
            field: eff.field,
            visible: Boolean(eff.value),
          });
          break;
        default:
          break;
      }
    }
  }

  /**
   * get_snapshot
   *
   * Returns a read-only snapshot of the current form state quickly (uses ref).
   *
   * @returns {FormState} current form state snapshot
   */
  function get_snapshot(): FormState {
    return form_state_ref.current;
  }

  const value: FormContextValue = {
    form_state,
    dispatch_action,
    apply_effects,
    get_snapshot,
  };

  return (
    <FormContext.Provider value={value}>{props.children}</FormContext.Provider>
  );
}

/**
 * use_form_context
 *
 * Hook for consumers to access FormContextValue.
 *
 * @returns {FormContextValue} context API
 */
export function use_form_context(): FormContextValue {
  return useContext(FormContext);
}
