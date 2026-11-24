import { apiFetch, ensureCsrfCookie } from "@/lib/api";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
};

export type LoginPayload = {
  email: string;
  password: string;
  remember: boolean;
};

type UserResponse = {
  user: AuthUser;
};

export async function login(payload: LoginPayload): Promise<AuthUser> {
  await ensureCsrfCookie();

  const data = await apiFetch<UserResponse>("/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return data.user;
}

export async function me(): Promise<AuthUser> {
  const data = await apiFetch<UserResponse>("/me");

  return data.user;
}

/**
 * Accept only internal paths as post-login destinations.
 */
export function getSafeNextPath(candidate: string | null): string {
  if (!candidate || !candidate.startsWith("/")) {
    return "/";
  }

  if (candidate.startsWith("//") || candidate.includes("\\")) {
    return "/";
  }

  if (/^\/login(?:[/?#]|$)/i.test(candidate)) {
    return "/";
  }

  return candidate;
}
