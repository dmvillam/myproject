import { Icon } from "@/components/Icon";

type RolesHeaderProps = {
  total: number;
  loading: boolean;
  canCreate: boolean;
  onCreate: () => void;
};

export function RolesHeader({
  total,
  loading,
  canCreate,
  onCreate,
}: RolesHeaderProps) {
  return (
    <header className="users-head">
      <div className="users-head-main">
        <h1 id="roles-title">Roles</h1>

        <div className="users-head-meta">
          <p>Gestiona los roles del panel.</p>

          {loading ? (
            <span className="users-count" aria-label="Cargando total de roles">
              —
            </span>
          ) : (
            <span className="users-count">
              {total} {total === 1 ? "rol" : "roles"}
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
            Nuevo rol
          </button>
        ) : null}
      </div>
    </header>
  );
}
