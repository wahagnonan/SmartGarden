export const APP_NAME = "SmartGarden";

export const API_ENDPOINTS = {
  AUTH_LOGIN: "/api/auth/login",
  AUTH_LOGOUT: "/api/auth/logout",
  SENSORS: "/api/sensors",
  IRRIGATION: "/api/irrigation",
} as const;

export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  DASHBOARD: "/dashboard",
  SERRES: "/dashboard/serres",
  SENSORS: "/dashboard/sensors",
  IRRIGATION: "/dashboard/irrigation",
} as const;