"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AccessDeniedPanel } from "@/components/auth/AccessDeniedPanel";
import { Icon } from "@/components/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";
import { ApiError, getErrorMessage } from "@/lib/api";
import { me } from "@/lib/auth";
import type { RolePermissions } from "@/lib/permissions";
import {
  ADMINISTRATOR_ROLE_ID,
  ROOT_ROLE_ID,
  deleteRole,
  listRoles,
} from "@/lib/roles";
import type { Role } from "@/lib/roles";
import { useCan, useSession, useSessionUpdater } from "@/lib/session";
import { RoleDialog } from "./RoleDialog";
import { RolePermissionsDialog } from "./RolePermissionsDialog";
import { RoleViewDialog } from "./RoleViewDialog";
import { RolesHeader } from "./RolesHeader";
import { RolesTable } from "./RolesTable";

type LoadState = "loading" | "ready" | "error";

type RoleDialogState =
  | { mode: "create" }
  | { mode: "edit"; role: Role }
  | null;

function RolesLoading() {
  return (
    <div className="users-loading" role="status" aria-live="polite">
      <span className="skeleton-row" />
      <span className="skeleton-row" />
      <span className="skeleton-row" />
      <span className="sr-only">Cargando roles…</span>
    </div>
  );
}

function RolesErrorPanel({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="users-error" role="alert">
      <h2>No se pudo cargar la lista</h2>
      <p>{message}</p>
      <button className="button button-action" type="button" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}

function RolesEmpty({
  canCreate,
  onCreate,
}: {
  canCreate: boolean;
  onCreate: () => void;
}) {
  return (
    <div className="users-empty">
      <h2>No hay roles todavía.</h2>
      <p>{canCreate ? "Crea el primer rol para empezar." : "No hay roles disponibles."}</p>
      {canCreate ? (
        <button className="button button-action" type="button" onClick={onCreate}>
          <Icon name="plus" size={16} />
          Nuevo rol
        </button>
      ) : null}
    </div>
  );
}

function SessionExpiredPanel() {
  return (
    <div className="users-error" role="alert">
      <h2>Tu sesión ha caducado</h2>
      <p>Vuelve a iniciar sesión para seguir gestionando roles.</p>
      <a className="button button-action" href="/login?next=%2Froles">
        Iniciar sesión
      </a>
    </div>
  );
}

export function RolesScreen() {
  const session = useSession();
  const updateSession = useSessionUpdater();
  const can = useCan();

  const canVisible = can("system.roles.visible");
  const canCreate = can("system.roles.create");
  const canUpdate = can("system.roles.update");
  const canDelete = can("system.roles.delete");
  const isRoot = session.role?.id === ROOT_ROLE_ID;

  const [roles, setRoles] = useState<Role[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [dialog, setDialog] = useState<RoleDialogState>(null);
  const [viewRole, setViewRole] = useState<Role | null>(null);
  const [permissionsRole, setPermissionsRole] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(
    null,
  );

  const abortRef = useRef<AbortController | null>(null);
  const requestId = useRef(0);
  const noticeId = useRef(0);

  function notify(message: string): void {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, message });
  }

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const load = useCallback(async (): Promise<void> => {
    abortRef.current?.abort();

    const controller = new AbortController();
    abortRef.current = controller;

    const id = requestId.current + 1;
    requestId.current = id;

    setState("loading");
    setLoadError(null);

    try {
      const data = await listRoles(controller.signal);

      if (controller.signal.aborted || id !== requestId.current) {
        return;
      }

      setRoles(data);
      setState("ready");
    } catch (cause) {
      if (controller.signal.aborted || id !== requestId.current) {
        return;
      }

      if (cause instanceof ApiError && cause.status === 401) {
        setSessionExpired(true);
        setState("ready");
        return;
      }

      if (cause instanceof ApiError && cause.status === 403) {
        setAccessDenied(true);
        setState("ready");
        return;
      }

      setLoadError(
        getErrorMessage(
          cause,
          "No se pudo cargar la lista de roles. Revisa tu conexión.",
        ),
      );
      setState("error");
    }
  }, []);

  useEffect(() => {
    if (!canVisible) {
      return;
    }

    let active = true;

    queueMicrotask(() => {
      if (active) {
        void load();
      }
    });

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [canVisible, load]);

  function refreshOwnSession(): void {
    void me()
      .then((user) => updateSession(user))
      .catch(() => {
        notify("Los permisos se guardaron, pero no se pudo refrescar la sesión.");
      });
  }

  function handleSaved(saved: Role, mode: "create" | "edit"): void {
    notify(mode === "create" ? "Rol creado." : "Rol actualizado.");
    setDialog(null);

    if (mode === "edit" && session.role?.id === saved.id) {
      refreshOwnSession();
    }

    void load();
  }

  function handlePermissionsSaved(saved: RolePermissions): void {
    setPermissionsRole(null);
    notify("Permisos actualizados.");

    if (session.role?.id === saved.role.id) {
      refreshOwnSession();
    }
  }

  function handleMissingRole(): void {
    setDialog(null);
    setViewRole(null);
    setPermissionsRole(null);
    notify("Ese rol ya no existe.");
    void load();
  }

  function requestDelete(role: Role): void {
    setDeleteError(null);
    setDeleteTarget(role);
  }

  function cancelDelete(): void {
    if (deleting) {
      return;
    }

    setDeleteTarget(null);
    setDeleteError(null);
  }

  async function confirmDelete(): Promise<void> {
    if (!deleteTarget || deleting) {
      return;
    }

    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteRole(deleteTarget.id);
      setDeleteTarget(null);
      notify("Rol eliminado.");
      void load();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        setDeleteTarget(null);
        setSessionExpired(true);
        return;
      }

      if (cause instanceof ApiError && cause.status === 404) {
        setDeleteTarget(null);
        notify("Ese rol ya no existe.");
        void load();
        return;
      }

      setDeleteError(
        getErrorMessage(
          cause,
          "No se pudo eliminar el rol. Inténtalo de nuevo.",
        ),
      );
    } finally {
      setDeleting(false);
    }
  }

  if (!canVisible || accessDenied) {
    return (
      <section className="users-page roles-page">
        <AccessDeniedPanel />
      </section>
    );
  }

  return (
    <section className="users-page roles-page" aria-labelledby="roles-title">
      <RolesHeader
        total={roles.length}
        loading={state === "loading"}
        canCreate={canCreate}
        onCreate={() => setDialog({ mode: "create" })}
      />

      <p className="sr-only" role="status" aria-live="polite">
        {notice?.message ?? ""}
      </p>

      {notice ? (
        <Toast
          key={notice.id}
          message={notice.message}
          onDismiss={dismissNotice}
        />
      ) : null}

      {sessionExpired ? <SessionExpiredPanel /> : null}

      {!sessionExpired && state === "loading" ? <RolesLoading /> : null}

      {!sessionExpired && state === "error" ? (
        <RolesErrorPanel
          message={loadError ?? "No se pudo cargar la lista de roles."}
          onRetry={() => {
            void load();
          }}
        />
      ) : null}

      {!sessionExpired && state === "ready" && roles.length === 0 ? (
        <RolesEmpty
          canCreate={canCreate}
          onCreate={() => setDialog({ mode: "create" })}
        />
      ) : null}

      {!sessionExpired && state === "ready" && roles.length > 0 ? (
        <RolesTable
          roles={roles}
          canUpdate={canUpdate}
          canDelete={canDelete}
          isRoot={isRoot}
          onView={setViewRole}
          onPermissions={setPermissionsRole}
          onDelete={requestDelete}
        />
      ) : null}

      {dialog ? (
        <RoleDialog
          mode={dialog.mode}
          role={dialog.mode === "edit" ? dialog.role : undefined}
          onClose={() => setDialog(null)}
          onSaved={(saved) => handleSaved(saved, dialog.mode)}
          onMissing={handleMissingRole}
        />
      ) : null}

      <RoleViewDialog
        role={viewRole}
        canUpdate={
          canUpdate &&
          ((viewRole?.id !== ROOT_ROLE_ID &&
            viewRole?.id !== ADMINISTRATOR_ROLE_ID) ||
            isRoot)
        }
        onClose={() => setViewRole(null)}
        onEdit={(role) => {
          setViewRole(null);
          setDialog({ mode: "edit", role });
        }}
      />

      <RolePermissionsDialog
        role={permissionsRole}
        onClose={() => setPermissionsRole(null)}
        onSaved={handlePermissionsSaved}
        onMissing={handleMissingRole}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Borrar rol"
        message={
          deleteTarget
            ? `¿Seguro que quieres borrar el rol ${deleteTarget.name}? Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Borrar"
        pending={deleting}
        error={deleteError}
        onConfirm={() => {
          void confirmDelete();
        }}
        onCancel={cancelDelete}
      />
    </section>
  );
}
