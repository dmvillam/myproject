type UsersSelectionBarProps = {
  count: number;
  onDelete: () => void;
  onClear: () => void;
};

export function UsersSelectionBar({
  count,
  onDelete,
  onClear,
}: UsersSelectionBarProps) {
  return (
    <div className="users-selection" role="status" aria-live="polite">
      <p className="users-selection-copy">
        <strong>{count}</strong>{" "}
        {count === 1 ? "usuario seleccionado" : "usuarios seleccionados"}
      </p>

      <div className="users-selection-actions">
        <button
          className="button button-danger"
          type="button"
          onClick={onDelete}
        >
          Borrar seleccionados
        </button>

        <button className="button button-ghost" type="button" onClick={onClear}>
          Cancelar selección
        </button>
      </div>
    </div>
  );
}
