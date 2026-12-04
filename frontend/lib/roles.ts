import { apiFetch, apiWrite } from "@/lib/api";

export const ROOT_ROLE_ID = 1;
export const ADMINISTRATOR_ROLE_ID = 3;

export type Role = {
  id: number;
  name: string;
  description: string | null;
  usersCount: number;
  createdAt: string;
  updatedAt: string;
};

export type RoleInput = {
  name: string;
  description: string | null;
};

export type RoleOption = {
  id: number;
  name: string;
};

type ApiRole = {
  id: number;
  name: string;
  description: string | null;
  users_count: number;
  created_at: string;
  updated_at: string;
};

type RolesResponse = {
  roles: ApiRole[];
};

type RoleResponse = {
  role: ApiRole;
};

type RoleOptionsResponse = {
  roles: RoleOption[];
};

function mapRole(role: ApiRole): Role {
  return {
    id: role.id,
    name: role.name,
    description: role.description,
    usersCount: role.users_count,
    createdAt: role.created_at,
    updatedAt: role.updated_at,
  };
}

export async function listRoles(signal?: AbortSignal): Promise<Role[]> {
  const data = await apiFetch<RolesResponse>("/roles", { signal });

  return data.roles.map(mapRole);
}

export async function listRoleOptions(
  signal?: AbortSignal,
): Promise<RoleOption[]> {
  const data = await apiFetch<RoleOptionsResponse>("/roles/options", {
    signal,
  });

  return data.roles;
}

export async function getRole(
  id: number,
  signal?: AbortSignal,
): Promise<Role> {
  const data = await apiFetch<RoleResponse>(`/roles/${id}`, { signal });

  return mapRole(data.role);
}

export async function createRole(input: RoleInput): Promise<Role> {
  const data = await apiWrite<RoleResponse>("/roles", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return mapRole(data.role);
}

export async function updateRole(
  id: number,
  input: RoleInput,
): Promise<Role> {
  const data = await apiWrite<RoleResponse>(`/roles/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

  return mapRole(data.role);
}

export async function deleteRole(id: number): Promise<void> {
  await apiWrite<void>(`/roles/${id}`, { method: "DELETE" });
}
