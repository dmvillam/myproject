"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AccessDeniedPanel } from "@/components/auth/AccessDeniedPanel";
import { Icon } from "@/components/Icon";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Toast } from "@/components/ui/Toast";
import { ApiError, getErrorMessage } from "@/lib/api";
import { me } from "@/lib/auth";
import {
  ADMINISTRATOR_ROLE_ID,
  ROOT_ROLE_ID,
  listRoleOptions,
} from "@/lib/roles";
import type { RoleOption } from "@/lib/roles";
import { useCan, useSession, useSessionUpdater } from "@/lib/session";
import {
  DEFAULT_PER_PAGE,
  USER_STATUS_IDS,
  deleteUsers,
  listUsers,
  resendInvitation,
  setUserStatus,
  updateUserField,
} from "@/lib/users";
import type {
  DirectoryUser,
  EditableUserField,
  PerPage,
  UsersMeta,
} from "@/lib/users";
import { UserCreateDialog } from "./UserCreateDialog";
import { UserDetailDialog } from "./UserDetailDialog";
import { UsersHeader } from "./UsersHeader";
import { UsersPagination } from "./UsersPagination";
import { UsersSelectionBar } from "./UsersSelectionBar";
import { UsersTable } from "./UsersTable";

type LoadState = "loading" | "ready" | "error";
type RolesState = "loading" | "ready" | "error";

type DeleteTarget = {
  ids: number[];
  label: string;
} | null;

function UsersLoading() {
  return (
    <div className="users-loading" role="status" aria-live="polite">
      <span className="skeleton-row" />
      <span className="skeleton-row" />
      <span className="skeleton-row" />
      <span className="sr-only">Cargando usuarios…</span>
    </div>
  );
}

function UsersErrorPanel({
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

function UsersEmpty({
  canCreate,
  onCreate,
}: {
  canCreate: boolean;
  onCreate: () => void;
}) {
  return (
    <div className="users-empty">
      <h2>No hay usuarios todavía.</h2>
      <p>{canCreate ? "Crea la primera cuenta para empezar." : "No hay usuarios disponibles."}</p>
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
  );
}

function SessionExpiredPanel() {
  return (
    <div className="users-error" role="alert">
      <h2>Tu sesión ha caducado</h2>
      <p>Vuelve a iniciar sesión para seguir gestionando usuarios.</p>
      <a className="button button-action" href="/login?next=%2Fusers">
        Iniciar sesión
      </a>
    </div>
  );
}

export function UsersScreen() {
  const session = useSession();
  const updateSession = useSessionUpdater();
  const can = useCan();

  const canVisible = can("system.users.visible");
  const canCreate = can("system.users.create");
  const canUpdate = can("system.users.update");
  const canDelete = can("system.users.delete");
  const isRoot = session.role?.id === ROOT_ROLE_ID;

  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [meta, setMeta] = useState<UsersMeta | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState<PerPage>(DEFAULT_PER_PAGE);
  const [state, setState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [detailUser, setDetailUser] = useState<DirectoryUser | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(
    null,
  );
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [rolesState, setRolesState] = useState<RolesState>("loading");
  const [rolesError, setRolesError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const rolesAbortRef = useRef<AbortController | null>(null);
  const requestId = useRef(0);
  const noticeId = useRef(0);

  function notify(message: string): void {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, message });
  }

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const load = useCallback(
    async (targetPage: number, targetPerPage: PerPage): Promise<void> => {
      abortRef.current?.abort();

      const controller = new AbortController();
      abortRef.current = controller;

      const id = requestId.current + 1;
      requestId.current = id;

      try {
        const data = await listUsers(targetPage, targetPerPage, controller.signal);

        if (controller.signal.aborted || id !== requestId.current) {
          return;
        }

        if (
          data.users.length === 0 &&
          data.meta.total > 0 &&
          data.meta.currentPage > data.meta.lastPage
        ) {
          setPage(data.meta.lastPage);
          return;
        }

        setUsers(data.users);
        setMeta(data.meta);
        setPage(data.meta.currentPage);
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
            "No se pudo cargar la lista de usuarios. Revisa tu conexión.",
          ),
        );
        setState("error");
      }
    },
    [],
  );

  useEffect(() => {
    if (!canVisible) {
      return;
    }

    let active = true;

    queueMicrotask(() => {
      if (active) {
        void load(page, perPage);
      }
    });

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [canVisible, page, perPage, load]);

  const loadRoles = useCallback(async (): Promise<void> => {
    rolesAbortRef.current?.abort();

    const controller = new AbortController();
    rolesAbortRef.current = controller;

    setRolesState("loading");
    setRolesError(null);

    try {
      const data = await listRoleOptions(controller.signal);

      if (controller.signal.aborted) {
        return;
      }

      setRoles(data);
      setRolesState("ready");
    } catch (cause) {
      if (controller.signal.aborted) {
        return;
      }

      if (cause instanceof ApiError && cause.status === 401) {
        setSessionExpired(true);
        return;
      }

      setRolesError(
        getErrorMessage(
          cause,
          "No se pudieron cargar los roles. Revisa tu conexión.",
        ),
      );
      setRolesState("error");
    }
  }, []);

  useEffect(() => {
    if (!canVisible || (!canCreate && !canUpdate)) {
      return;
    }

    let active = true;

    queueMicrotask(() => {
      if (active) {
        void loadRoles();
      }
    });

    return () => {
      active = false;
      rolesAbortRef.current?.abort();
    };
  }, [canCreate, canUpdate, canVisible, loadRoles]);

  const allSelected = users.length > 0 && selected.size === users.length;
  const someSelected = selected.size > 0 && !allSelected;

  function toggleAll(): void {
    setSelected(
      allSelected ? new Set<number>() : new Set(users.map((user) => user.id)),
    );
  }

  function toggleOne(id: number): void {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  function handlePage(next: number): void {
    if (next === page) {
      return;
    }

    setSelected(new Set());
    setLoadError(null);
    setState("loading");
    setPage(next);
  }

  function handlePerPage(next: PerPage): void {
    setSelected(new Set());
    setLoadError(null);
    setState("loading");
    setPage(1);
    setPerPage(next);
  }

  function retry(): void {
    setLoadError(null);
    setState("loading");
    void load(page, perPage);
  }

  async function saveUserField(
    userId: number,
    field: EditableUserField,
    value: string,
  ): Promise<void> {
    try {
      const updated = await updateUserField(userId, field, value);
      let refreshFailed = false;

      setUsers((current) =>
        current.map((user) => (user.id === userId ? updated : user)),
      );
      setDetailUser((current) =>
        current && current.id === userId ? updated : current,
      );

      if (userId === session.id) {
        if (field === "role_id") {
          try {
            const refreshed = await me();
            updateSession(refreshed);
            void loadRoles();
          } catch {
            refreshFailed = true;
          }
        } else {
          updateSession({
            ...session,
            name: updated.name,
            email: updated.email,
          });
        }
      }

      notify(
        refreshFailed
          ? "Rol actualizado, pero no se pudo refrescar la sesión."
          : field === "name"
            ? "Nombre actualizado."
            : field === "email"
              ? "Correo actualizado."
              : "Rol actualizado.",
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        setDetailUser(null);
        setSessionExpired(true);
        return;
      }

      if (cause instanceof ApiError && cause.status === 404) {
        setDetailUser(null);
        notify("Ese usuario ya no existe.");
        void load(page, perPage);
        return;
      }

      throw cause;
    }
  }

  async function saveUserStatus(
    userId: number,
    active: boolean,
  ): Promise<void> {
    try {
      const updated = await setUserStatus(userId, active);

      setUsers((current) =>
        current.map((user) => (user.id === userId ? updated : user)),
      );
      setDetailUser((current) =>
        current && current.id === userId ? updated : current,
      );

      notify(
        updated.status?.id === USER_STATUS_IDS.INACTIVE
          ? "Usuario inhabilitado."
          : updated.status?.id === USER_STATUS_IDS.PENDING
            ? "Usuario pendiente de verificación."
            : "Usuario activado.",
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        setDetailUser(null);
        setSessionExpired(true);
        return;
      }

      if (cause instanceof ApiError && cause.status === 404) {
        setDetailUser(null);
        notify("Ese usuario ya no existe.");
        void load(page, perPage);
        return;
      }

      throw cause;
    }
  }

  function handleCreated(_user: DirectoryUser, emailSent: boolean): void {
    notify(
      emailSent
        ? "Usuario creado. Enviamos la invitación por correo."
        : "Usuario creado, pero no se pudo enviar la invitación.",
    );
    setSelected(new Set());

    if (page !== 1) {
      setPage(1);
      return;
    }

    void load(1, perPage);
  }

  async function resendUserInvitation(userId: number): Promise<void> {
    try {
      const result = await resendInvitation(userId);

      notify(
        result.emailSent
          ? "Solicitud reenviada. El usuario recibirá el correo para establecer su contraseña."
          : "No se pudo enviar la solicitud. Inténtalo de nuevo.",
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        setDetailUser(null);
        setSessionExpired(true);
        return;
      }

      if (cause instanceof ApiError && cause.status === 404) {
        setDetailUser(null);
        notify("Ese usuario ya no existe.");
        void load(page, perPage);
        return;
      }

      throw cause;
    }
  }

  function requestDelete(user: DirectoryUser): void {
    if (!canDelete) {
      return;
    }

    setDeleteError(null);
    setDeleteTarget({ ids: [user.id], label: user.name });
  }

  function requestBulkDelete(): void {
    if (!canDelete || selected.size === 0) {
      return;
    }

    setDeleteError(null);
    setDeleteTarget({
      ids: [...selected],
      label:
        selected.size === 1 ? "1 usuario" : `${selected.size} usuarios`,
    });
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
      const deleted = await deleteUsers(deleteTarget.ids);
      const removedIds = deleteTarget.ids;

      setDeleteTarget(null);
      setSelected(new Set());

      if (detailUser && removedIds.includes(detailUser.id)) {
        setDetailUser(null);
      }

      const totalAfter = Math.max(0, (meta?.total ?? 0) - deleted);
      const lastPageAfter = Math.max(1, Math.ceil(totalAfter / perPage));
      const targetPage = Math.min(page, lastPageAfter);

      notify(
        deleted === 1 ? "Usuario eliminado." : `${deleted} usuarios eliminados.`,
      );

      if (targetPage !== page) {
        setPage(targetPage);
      } else {
        await load(targetPage, perPage);
      }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        setDeleteTarget(null);
        setSessionExpired(true);
        return;
      }

      setDeleteError(
        getErrorMessage(
          cause,
          "No se pudieron eliminar los usuarios. Inténtalo de nuevo.",
        ),
      );
    } finally {
      setDeleting(false);
    }
  }

  if (!canVisible || accessDenied) {
    return (
      <section className="users-page">
        <AccessDeniedPanel />
      </section>
    );
  }

  return (
    <section className="users-page" aria-labelledby="users-title">
      <UsersHeader
        total={meta?.total ?? null}
        canCreate={canCreate}
        onCreate={() => setCreateOpen(true)}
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

      {!sessionExpired && canDelete && selected.size > 0 && meta ? (
        <UsersSelectionBar
          count={selected.size}
          onDelete={requestBulkDelete}
          onClear={() => setSelected(new Set())}
        />
      ) : null}

      {!sessionExpired && state === "loading" ? <UsersLoading /> : null}

      {!sessionExpired && state === "error" ? (
        <UsersErrorPanel
          message={loadError ?? "No se pudo cargar la lista de usuarios."}
          onRetry={retry}
        />
      ) : null}

      {!sessionExpired && state === "ready" && users.length === 0 ? (
        <UsersEmpty
          canCreate={canCreate}
          onCreate={() => setCreateOpen(true)}
        />
      ) : null}

      {!sessionExpired && state === "ready" && users.length > 0 ? (
        <>
          <UsersTable
            users={users}
            selected={selected}
            currentUserId={session.id}
            allSelected={allSelected}
            someSelected={someSelected}
            canDelete={canDelete}
            onSelect={toggleOne}
            onToggleAll={toggleAll}
            onView={setDetailUser}
            onDelete={requestDelete}
          />

          <UsersPagination
            meta={meta ?? {
              currentPage: page,
              perPage,
              total: users.length,
              lastPage: 1,
              from: 1,
              to: users.length,
            }}
            page={page}
            perPage={perPage}
            onPage={handlePage}
            onPerPage={handlePerPage}
          />
        </>
      ) : null}

      {createOpen && canCreate ? (
        <UserCreateDialog
          roles={roles}
          rolesState={rolesState}
          rolesError={rolesError}
          onRetryRoles={() => {
            void loadRoles();
          }}
          onClose={() => setCreateOpen(false)}
          onCreated={handleCreated}
        />
      ) : null}

      <UserDetailDialog
        user={detailUser}
        roles={roles}
        rolesState={rolesState}
        rolesError={rolesError}
        onRetryRoles={() => {
          void loadRoles();
        }}
        readOnly={!canUpdate}
        canChangeStatus={canUpdate}
        roleLocked={
          !isRoot &&
          (detailUser?.role?.id === ROOT_ROLE_ID ||
            detailUser?.role?.id === ADMINISTRATOR_ROLE_ID)
        }
        onClose={() => setDetailUser(null)}
        canResendInvitation={isRoot}
        onResendInvitation={() => {
          if (!detailUser) {
            return Promise.resolve();
          }

          return resendUserInvitation(detailUser.id);
        }}
        onStatusChange={(active) => {
          if (!detailUser) {
            return Promise.resolve();
          }

          return saveUserStatus(detailUser.id, active);
        }}
        onUpdate={saveUserField}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Borrar usuarios"
        message={
          deleteTarget
            ? `¿Seguro que quieres borrar a ${deleteTarget.label}? El usuario dejará de aparecer en el listado.`
            : ""
        }
        confirmLabel="Borrar"
        pending={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onCancel={cancelDelete}
      />
    </section>
  );
}
