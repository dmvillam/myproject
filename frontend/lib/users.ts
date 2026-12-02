import { apiFetch, apiWrite } from "@/lib/api";

export const PER_PAGE_OPTIONS = [5, 10, 25, 50, 100] as const;

export type PerPage = (typeof PER_PAGE_OPTIONS)[number];

export const DEFAULT_PER_PAGE: PerPage = 10;

export type DirectoryUser = {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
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
  generated_password?: string | null;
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
  password?: string;
};

export async function createUser(
  input: CreateUserInput,
): Promise<{ user: DirectoryUser; generatedPassword: string | null }> {
  const data = await apiWrite<UserResponse>("/users", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return {
    user: mapUser(data.user),
    generatedPassword: data.generated_password ?? null,
  };
}

export type UpdateUserInput = {
  name?: string;
  email?: string;
  password?: string;
};

export async function updateUser(
  id: number,
  input: UpdateUserInput,
): Promise<DirectoryUser> {
  const data = await apiWrite<UserResponse>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return mapUser(data.user);
}

export async function deleteUsers(ids: number[]): Promise<number> {
  const data = await apiWrite<DeleteResponse>("/users", {
    method: "DELETE",
    body: JSON.stringify({ ids }),
  });

  return data.deleted;
}
