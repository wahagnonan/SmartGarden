const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const FRONTEND_CALLBACK = "http://localhost:3000/auth/callback";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorMessage = `Error ${response.status}`;
    try {
      const error = await response.json();
      errorMessage = JSON.stringify(error);
    } catch {
      errorMessage = response.statusText;
    }
    throw new ApiError(response.status, errorMessage);
  }
  
  const text = await response.text();
  if (!text) return {} as T;
  
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(response.status, "Invalid JSON response");
  }
}

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  
  return headers;
}

export async function storeRefreshToken(refresh: string): Promise<void> {
  await fetch(`${API_BASE_URL}/api/users/set-cookie/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ refresh }),
  });
}

export async function login(username: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/jwt/create/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });

  const data = await handleResponse<{ access: string; refresh: string; user: { id: number; email: string; username: string } }>(response);
  
  if (data.access) {
    accessToken = data.access;
  }
  
  if (data.refresh) {
    await storeRefreshToken(data.refresh);
  }
  
  return data;
}

export async function register(email: string, username: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/users/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, username, password }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(response.status, JSON.stringify(error));
  }

  return login(username, password);
}

export function logout() {
  accessToken = null;
  fetch(`${API_BASE_URL}/api/users/delete-cookie/`, {
    method: "POST",
    credentials: "include",
  });
}

export async function refreshAccessToken(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/jwt/refresh/`, {
      method: "POST",
      credentials: "include",
    });

    if (!response.ok) {
      accessToken = null;
      return false;
    }

    const data = await response.json();
    accessToken = data.access;
    return true;
  } catch {
    accessToken = null;
    return false;
  }
}

export async function getCurrentUser() {
  const response = await fetch(`${API_BASE_URL}/api/auth/users/me/`, {
    headers: getHeaders(),
  });

  if (!response.ok) {
    throw new ApiError(response.status, "Not authenticated");
  }

  return response.json();
}

export async function initGoogleOAuth(): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/auth/o/google-oauth2/?redirect_uri=${encodeURIComponent(FRONTEND_CALLBACK)}`
  );
  const data = await handleResponse<{ authorization_url: string }>(response);
  window.location.href = data.authorization_url;
}

export async function initFacebookOAuth(): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/auth/o/facebook/?redirect_uri=${encodeURIComponent(FRONTEND_CALLBACK)}`
  );
  const data = await handleResponse<{ authorization_url: string }>(response);
  window.location.href = data.authorization_url;
}

export async function completeGoogleAuth(): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  
  if (!code || !state) {
    throw new Error("Missing code or state");
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/o/google-oauth2/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ code, state }),
  });

  const data = await handleResponse<{ access: string; refresh: string }>(response);
  
  if (data.access) {
    accessToken = data.access;
    await storeRefreshToken(data.refresh);
  }
}

export async function completeFacebookAuth(): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  
  if (!code || !state) {
    throw new Error("Missing code or state");
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/o/facebook/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ code, state }),
  });

  const data = await handleResponse<{ access: string; refresh: string }>(response);
  
  if (data.access) {
    accessToken = data.access;
    await storeRefreshToken(data.refresh);
  }
}