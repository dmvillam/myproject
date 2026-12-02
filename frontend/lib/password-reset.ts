import { apiWrite } from "@/lib/api";

type MessageResponse = {
  message: string;
};

export type ResetPasswordInput = {
  token: string;
  email: string;
  password: string;
  passwordConfirmation: string;
};

export async function requestPasswordReset(email: string): Promise<string> {
  const data = await apiWrite<MessageResponse>("/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });

  return data.message;
}

export async function resetPassword(
  input: ResetPasswordInput,
): Promise<string> {
  const data = await apiWrite<MessageResponse>("/reset-password", {
    method: "POST",
    body: JSON.stringify({
      token: input.token,
      email: input.email,
      password: input.password,
      password_confirmation: input.passwordConfirmation,
    }),
  });

  return data.message;
}
