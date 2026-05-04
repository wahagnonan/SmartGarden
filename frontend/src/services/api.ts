const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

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
}

export async function refreshAccessToken(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/jwt/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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

export function getGoogleAuthUrl(): string {
  return `${API_BASE_URL}/api/auth/oauth/google/`;
}

export function getFacebookAuthUrl(): string {
  return `${API_BASE_URL}/api/auth/oauth/facebook/`;
}

export async function completeGoogleAuth(code: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/oauth/complete/google-oauth2/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });

  return handleResponse(response);
}

export async function completeFacebookAuth(code: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/oauth/complete/facebook/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });

  return handleResponse(response);
}