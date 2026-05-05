const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class PasswordError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PasswordError";
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/users/reset_password/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new PasswordError(JSON.stringify(error));
  }
}

export async function confirmPasswordReset(
  uid: string,
  token: string,
  newPassword: string,
  reNewPassword: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/users/reset_password_confirm/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      uid,
      token,
      new_password: newPassword,
      re_new_password: reNewPassword,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new PasswordError(JSON.stringify(error));
  }
}