const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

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

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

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

async function fetchWithAuth<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {}),
    },
  });

  if (response.status === 401 && !url.includes("/token/refresh/")) {
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = refreshAccessToken();
    }

    const refreshed = await refreshPromise;
    isRefreshing = false;
    refreshPromise = null;

    if (refreshed) {
      const retryResponse = await fetch(url, {
        ...options,
        headers: {
          ...getHeaders(),
          ...(options.headers || {}),
        },
      });
      return handleResponse<T>(retryResponse);
    }

    accessToken = null;
  }

  return handleResponse<T>(response);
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
  const response = await fetch(`${API_BASE_URL}/api/users/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });

  const data = await handleResponse<{ access: string; user: { id: number; email: string; username: string } }>(response);
  
  if (data.access) {
    accessToken = data.access;
  }
  
  return data;
}

export async function register(email: string, username: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/api/users/register/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, username, password, password2: password }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(response.status, JSON.stringify(error));
  }

  return login(username, password);
}

export async function logout() {
  accessToken = null;
  try {
    await fetch(`${API_BASE_URL}/api/users/logout/`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
  }
}

export async function refreshAccessToken(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users/token/refresh/`, {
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
  return fetchWithAuth(`${API_BASE_URL}/api/users/me/`);
}

export interface Greenhouse {
  id: string;
  name: string;
  location: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateGreenhouseData {
  name: string;
  location: string;
  description?: string;
}

export async function getGreenhouses(): Promise<Greenhouse[]> {
  return fetchWithAuth(`${API_BASE_URL}/api/serres/`);
}

export async function getGreenhouse(id: string): Promise<Greenhouse> {
  return fetchWithAuth(`${API_BASE_URL}/api/serres/${id}/`);
}

export async function createGreenhouse(data: CreateGreenhouseData): Promise<Greenhouse> {
  return fetchWithAuth(`${API_BASE_URL}/api/serres/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateGreenhouse(id: string, data: Partial<CreateGreenhouseData>): Promise<Greenhouse> {
  return fetchWithAuth(`${API_BASE_URL}/api/serres/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteGreenhouse(id: string): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/api/serres/${id}/`, {
    method: "DELETE",
  });
}
