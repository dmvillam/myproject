import { apiFetch, apiWrite } from "@/lib/api";

export const PER_PAGE_OPTIONS = [5, 10, 25, 50, 100] as const;

export type PerPage = (typeof PER_PAGE_OPTIONS)[number];

export const DEFAULT_PER_PAGE: PerPage = 10;

export const USER_STATUS_IDS = {
  ACTIVE: 1,
  PENDING: 2,
  INACTIVE: 3,
} as const;

export type EditableUserField = "name" | "email" | "role_id";

export type UserRole = {
  id: number;
  name: string;
};

export type UserStatus = {
  id: number;
  label: string;
  description: string | null;
};

export type DirectoryUser = {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  status: UserStatus | null;
  role: UserRole | null;
  createdAt: string;
  updatedAt: string;
};

export type UsersMeta = {
  currentPage: number;
  perPage: number;
  total: number;
  lastPage: number;
  from: number | null;
  to: number | null;
};

export type UsersPage = {
  users: DirectoryUser[];
  meta: UsersMeta;
};

type ApiUser = {
  id: number;
  name: string;
  email: string;
  email_verified: boolean;
  status: UserStatus | null;
  role: UserRole | null;
  created_at: string;
  updated_at: string;
};

type ApiMeta = {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
};

type UsersResponse = {
  users: ApiUser[];
  meta: ApiMeta;
};

type UserResponse = {
  user: ApiUser;
};

type ResetUserPasswordResponse = {
  user: ApiUser;
  email_sent: boolean;
};

type CreateUserResponse = {
  user: ApiUser;
  email_sent: boolean;
};

type DeleteResponse = {
  deleted: number;
};

function mapUser(user: ApiUser): DirectoryUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.email_verified,
    status: user.status,
    role: user.role,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function mapMeta(meta: ApiMeta): UsersMeta {
  return {
    currentPage: meta.current_page,
    perPage: meta.per_page,
    total: meta.total,
    lastPage: meta.last_page,
    from: meta.from,
    to: meta.to,
  };
}

export async function listUsers(
  page: number,
  perPage: number,
  signal?: AbortSignal,
): Promise<UsersPage> {
  const query = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
  });

  const data = await apiFetch<UsersResponse>(`/users?${query.toString()}`, {
    signal,
  });

  return {
    users: data.users.map(mapUser),
    meta: mapMeta(data.meta),
  };
}

export type CreateUserInput = {
  name: string;
  email: string;
  roleId: number;
};

export async function createUser(
  input: CreateUserInput,
): Promise<{ user: DirectoryUser; emailSent: boolean }> {
  const data = await apiWrite<CreateUserResponse>("/users", {
    method: "POST",
    body: JSON.stringify({
      name: input.name,
      email: input.email,
      role_id: input.roleId,
    }),
  });

  return {
    user: mapUser(data.user),
    emailSent: data.email_sent,
  };
}

export type UpdateUserInput = {
  name?: string;
  email?: string;
  password?: string;
  roleId?: number;
};

export async function updateUser(
  id: number,
  input: UpdateUserInput,
): Promise<DirectoryUser> {
  const data = await apiWrite<UserResponse>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      ...input,
      role_id: input.roleId,
    }),
  });

  return mapUser(data.user);
}

export async function updateUserField(
  id: number,
  field: EditableUserField,
  value: string,
): Promise<DirectoryUser> {
  const data = await apiWrite<UserResponse>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ field, value }),
  });

  return mapUser(data.user);
}

export async function setUserStatus(
  id: number,
  active: boolean,
): Promise<DirectoryUser> {
  const data = await apiWrite<UserResponse>(`/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ active }),
  });

  return mapUser(data.user);
}

export async function resetUserPassword(
  id: number,
  password: string,
): Promise<{ user: DirectoryUser; emailSent: boolean }> {
  const data = await apiWrite<ResetUserPasswordResponse>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ password }),
  });

  return {
    user: mapUser(data.user),
    emailSent: data.email_sent,
  };
}

export async function deleteUsers(ids: number[]): Promise<number> {
  const data = await apiWrite<DeleteResponse>("/users", {
    method: "DELETE",
    body: JSON.stringify({ ids }),
  });

  return data.deleted;
}
