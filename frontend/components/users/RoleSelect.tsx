"use client";

type RoleOption = {
  id: number;
  name: string;
};

type RolesState = "loading" | "ready" | "error";

type RoleSelectProps = {
  id: string;
  label: string;
  value: number | "";
  roles: RoleOption[];
  state: RolesState;
  error?: string | null;
  disabled?: boolean;
  placeholder: string;
  allowEmpty?: boolean;
  onChange: (value: number | "") => void;
  onRetry?: () => void;
};

export function RoleSelect({
  id,
  label,
  value,
  roles,
  state,
  error,
  disabled = false,
  placeholder,
  allowEmpty = false,
  onChange,
  onRetry,
}: RoleSelectProps) {
  const describedBy = [
    state === "loading" ? `${id}-hint` : null,
    state === "error" || error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="form-field role-select">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>

      <select
        id={id}
        className="form-input"
        value={value}
        disabled={disabled || state !== "ready"}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(event) => {
          const next = event.target.value;

          onChange(next === "" ? "" : Number(next));
        }}
      >
        {allowEmpty ? <option value="">{placeholder}</option> : null}

        {roles.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </select>

      {state === "loading" ? (
        <p className="form-hint" id={`${id}-hint`}>
          Cargando roles…
        </p>
      ) : null}

      {state === "error" ? (
        <div className="role-select-status">
          <p className="form-error" id={`${id}-error`} role="alert">
            {error ?? "No se pudieron cargar los roles."}
          </p>
          {onRetry ? (
            <button
              className="button button-ghost"
              type="button"
              onClick={onRetry}
            >
              Reintentar
            </button>
          ) : null}
        </div>
      ) : null}

      {state === "ready" && error ? (
        <p className="form-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
