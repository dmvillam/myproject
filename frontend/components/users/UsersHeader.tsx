import { Icon } from "@/components/Icon";

type UsersHeaderProps = {
  total: number | null;
  canCreate: boolean;
  onCreate: () => void;
};

export function UsersHeader({
  total,
  canCreate,
  onCreate,
}: UsersHeaderProps) {
  return (
    <header className="users-head">
      <div className="users-head-main">
        <h1 id="users-title">Usuarios</h1>

        <div className="users-head-meta">
          <p>Gestiona las cuentas con acceso al panel.</p>

          {total === null ? (
            <span className="users-count" aria-label="Cargando total de usuarios">
              —
            </span>
          ) : (
            <span className="users-count">
              {total} {total === 1 ? "usuario" : "usuarios"}
            </span>
          )}
        </div>
      </div>

      <div className="users-head-actions">
        {canCreate ? (
          <button
            className="button button-action"
            type="button"
            onClick={onCreate}
          >
            <Icon name="plus" size={16} />
            Nuevo usuario
          </button>
        ) : null}
      </div>
    </header>
  );
}
