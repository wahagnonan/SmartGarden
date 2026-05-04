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

export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...options.headers as Record<string, string>,
  };
  
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  
  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      headers["Authorization"] = `Bearer ${accessToken}`;
      const retryResponse = await fetch(url, {
        ...options,
        headers,
      });
      if (!retryResponse.ok) {
        throw new ApiError(retryResponse.status, `API Error: ${retryResponse.statusText}`);
      }
      return retryResponse.json();
    }
    throw new ApiError(401, "Unauthorized");
  }

  if (!response.ok) {
    throw new ApiError(response.status, `API Error: ${response.statusText}`);
  }

  return response.json();
}

export async function login(username: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new ApiError(response.status, error.detail || "Login failed");
  }

  const data = await response.json();
  
  if (data.access) {
    accessToken = data.access;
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
    const error = await response.json();
    throw new ApiError(response.status, JSON.stringify(error));
  }

  return login(username, password);
}

export async function logout() {
  accessToken = null;
  await deleteRefreshToken();
}

export async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return false;

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!response.ok) {
      accessToken = null;
      await deleteRefreshToken();
      return false;
    }

    const data = await response.json();
    accessToken = data.access;
    return true;
  } catch {
    accessToken = null;
    await deleteRefreshToken();
    return false;
  }
}

export async function getCurrentUser() {
  return fetchApi<{ id: number; email: string; username: string }>("/api/auth/me/");
}

export async function storeRefreshToken(token: string): Promise<void> {
  await fetch("/api/auth/set-cookie/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: token }),
  });
}

export async function getRefreshToken(): Promise<string | null> {
  const response = await fetch("/api/auth/get-cookie/", {
    method: "GET",
  });
  if (!response.ok) return null;
  const data = await response.json();
  return data.refresh || null;
}

export async function deleteRefreshToken(): Promise<void> {
  await fetch("/api/auth/delete-cookie/", {
    method: "POST",
  });
}

export function getGoogleAuthUrl(): string {
  const redirectUri = encodeURIComponent(
    process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI || "http://localhost:3000/auth/callback/google"
  );
  return `${API_BASE_URL}/api/auth/oauth/google/?redirect_uri=${redirectUri}`;
}

export function getFacebookAuthUrl(): string {
  const redirectUri = encodeURIComponent(
    process.env.NEXT_PUBLIC_FACEBOOK_REDIRECT_URI || "http://localhost:3000/auth/callback/facebook"
  );
  return `${API_BASE_URL}/api/auth/oauth/facebook/?redirect_uri=${redirectUri}`;
}

export async function completeGoogleAuth(code: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/complete/google-oauth2/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });

  if (!response.ok) {
    throw new ApiError(response.status, "Social auth failed");
  }

  const data = await response.json();
  if (data.access_token) {
    accessToken = data.access_token;
    await storeRefreshToken(data.refresh_token);
  }
  return data;
}

export async function completeFacebookAuth(code: string) {
  const response = await fetch(`${API_BASE_URL}/api/auth/complete/facebook/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });

  if (!response.ok) {
    throw new ApiError(response.status, "Social auth failed");
  }

  const data = await response.json();
  if (data.access_token) {
    accessToken = data.access_token;
    await storeRefreshToken(data.refresh_token);
  }
  return data;
}