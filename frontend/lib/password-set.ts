import { apiWrite } from "@/lib/api";

type MessageResponse = {
  message: string;
};

export type SetPasswordInput = {
  token: string;
  email: string;
  password: string;
  passwordConfirmation: string;
};

export async function setPassword(
  input: SetPasswordInput,
): Promise<string> {
  const data = await apiWrite<MessageResponse>("/password-set", {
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
