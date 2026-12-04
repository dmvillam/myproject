import { apiFetch, apiWrite } from "@/lib/api";
import { mapModule } from "@/lib/modules";
import type { ApiModule, Module } from "@/lib/modules";

export type PermissionHeaderKey = "visible" | "create" | "update" | "delete";

export type PermissionHeader = {
  id: number;
  name: string;
  description: string | null;
  key: PermissionHeaderKey;
};

export type RolePermissions = {
  role: { id: number; name: string };
  modules: Module[];
  headers: PermissionHeader[];
  permissions: string[];
  disabled: string[];
};

type ApiRolePermissions = {
  role: { id: number; name: string };
  modules: ApiModule[];
  headers: PermissionHeader[];
  permissions: string[];
  disabled: string[];
};

export function permissionKey(
  modulePath: string,
  headerKey: PermissionHeaderKey,
): string {
  return `${modulePath}.${headerKey}`;
}

function mapRolePermissions(data: ApiRolePermissions): RolePermissions {
  return {
    role: data.role,
    modules: data.modules.map(mapModule),
    headers: data.headers,
    permissions: data.permissions,
    disabled: data.disabled,
  };
}

export async function getRolePermissions(
  roleId: number,
  signal?: AbortSignal,
): Promise<RolePermissions> {
  const data = await apiFetch<ApiRolePermissions>(
    `/roles/${roleId}/permissions`,
    { signal },
  );

  return mapRolePermissions(data);
}

export async function updateRolePermissions(
  roleId: number,
  permissions: string[],
): Promise<RolePermissions> {
  const data = await apiWrite<ApiRolePermissions>(
    `/roles/${roleId}/permissions`,
    {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    },
  );

  return mapRolePermissions(data);
}
