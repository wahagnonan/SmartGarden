const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";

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
    credentials: "include",
    headers: {
      ...getHeaders(),
      ...(options.headers || {}),
    },
  });

  if (response.status === 401 && !url.includes("/token/refresh/")) {
    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
    }

    const refreshed = await refreshPromise;

    if (refreshed) {
      const retryResponse = await fetch(url, {
        ...options,
        credentials: "include",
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

  const data = await handleResponse<{ access: string; user: { id: number; email: string; username: string; is_staff: boolean } }>(response);
  
  if (data.access) {
    accessToken = data.access;
  }
  
  return data;
}

export async function register(email: string, username: string, password: string) {
  const response = await fetch(`${API_BASE_URL}/api/users/register/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, username, password, password2: password }),
  });

  const data = await handleResponse<{ access: string; user: { id: number; email: string; username: string; is_staff: boolean } }>(response);

  if (data.access) {
    accessToken = data.access;
  }

  return data;
}

export async function logout() {
  try {
    await fetch(`${API_BASE_URL}/api/users/logout/`, {
      method: "POST",
      credentials: "include",
      headers: getHeaders(),
    });
  } finally {
    accessToken = null;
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

export async function getCurrentUser(): Promise<{ id: number; username: string; email: string; is_staff: boolean }> {
  return fetchWithAuth(`${API_BASE_URL}/api/users/me/`);
}

export interface Greenhouse {
  id: string;
  name: string;
  greenhouse_type: "tunnel" | "glass" | "multi_span" | "dome" | "vertical";
  greenhouse_type_display: string;
  status: "active" | "maintenance" | "offline" | "setup";
  status_display: string;
  surface: number | null;
  city: string;
  country: string;
  location: string;
  description?: string;
  pairing_code: string;
  equipment_states?: Record<string, boolean>;
  auto_mode: boolean;
  temp_min: number | null;
  temp_max: number | null;
  humidity_min: number | null;
  humidity_max: number | null;
  soil_humidity_min: number | null;
  soil_humidity_max: number | null;
  light_hours_per_day: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateGreenhouseData {
  name: string;
  greenhouse_type?: string;
  status?: string;
  surface?: number | null;
  city?: string;
  country?: string;
  location?: string;
  description?: string;
  auto_mode?: boolean;
  temp_min?: number | null;
  temp_max?: number | null;
  humidity_min?: number | null;
  humidity_max?: number | null;
  soil_humidity_min?: number | null;
  soil_humidity_max?: number | null;
  light_hours_per_day?: number | null;
}

export async function getGreenhouses(search?: string, status?: string): Promise<Greenhouse[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/greenhouses/${query}`);
}

export async function getGreenhouse(id: string): Promise<Greenhouse> {
  return fetchWithAuth(`${API_BASE_URL}/api/greenhouses/${id}/`);
}

export async function createGreenhouse(data: CreateGreenhouseData): Promise<Greenhouse> {
  return fetchWithAuth(`${API_BASE_URL}/api/greenhouses/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateGreenhouse(id: string, data: Partial<CreateGreenhouseData>): Promise<Greenhouse> {
  return fetchWithAuth(`${API_BASE_URL}/api/greenhouses/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteGreenhouse(id: string): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/api/greenhouses/${id}/`, {
    method: "DELETE",
  });
}

export const GREENHOUSE_TYPE_LABELS: Record<string, string> = {
  tunnel: "Tunnel",
  glass: "Verre",
  multi_span: "Multichapelle",
  dome: "Dôme",
  vertical: "Verticale",
};

export const GREENHOUSE_STATUS_LABELS: Record<string, string> = {
  active: "Active",
  maintenance: "Maintenance",
  offline: "Hors ligne",
  setup: "Configuration",
};

export type ToggleEquipmentType = "pump" | "fan" | "light";

export async function toggleEquipment(id: string, equipment: ToggleEquipmentType, state: boolean): Promise<Record<string, boolean>> {
  return fetchWithAuth(`${API_BASE_URL}/api/greenhouses/${id}/toggle_equipment/`, {
    method: "POST",
    body: JSON.stringify({ equipment, state }),
  });
}

export interface GreenhouseAlert {
  title: string;
  message: string;
  type: "error" | "warning" | "success" | "info";
  created_at: string;
}

export async function getGreenhouseAlerts(id: string): Promise<GreenhouseAlert[]> {
  return fetchWithAuth(`${API_BASE_URL}/api/greenhouses/${id}/alerts/`);
}

export async function getReadings(
  greenhouseId: string,
  limit = 20,
): Promise<SensorReading[]> {
  return fetchWithAuth(`${API_BASE_URL}/api/readings/?greenhouse_id=${encodeURIComponent(greenhouseId)}&limit=${limit}`);
}

export interface SensorDevice {
  id: string;
  device_id: string;
  sensor_type: string;
  greenhouse: string;
  last_seen_at: string | null;
  is_active: boolean;
  created_at: string;
}

export async function getSensorDevices(greenhouseId?: string): Promise<SensorDevice[]> {
  const query = greenhouseId ? `?greenhouse_id=${encodeURIComponent(greenhouseId)}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/devices/${query}`);
}

export interface SensorReading {
  id: number;
  greenhouse: string;
  device: string;
  temperature: number | null;
  ph: number | null;
  humidity: number | null;
  soil_humidity: number | null;
  luminosity: number | null;
  gas_state: boolean | null;
  water_level: number | null;
  raw_payload: Record<string, unknown>;
  created_at: string;
}

export async function getLatestReadings(
  greenhouseId?: string,
): Promise<SensorReading[]> {
  const query = greenhouseId
    ? `?greenhouse_id=${encodeURIComponent(greenhouseId)}`
    : "";
  return fetchWithAuth(`${API_BASE_URL}/api/readings/latest/${query}`);
}

export interface AutomationRule {
  id: string;
  greenhouse: string;
  name: string;
  description: string;
  metric: string;
  operator: string;
  threshold: number;
  action: string;
  trigger_type: "sensor_threshold" | "time_schedule" | "crop_stage";
  trigger_conditions: Record<string, unknown>;
  action_type: "actuator_control" | "send_alert" | "adjust_settings";
  action_config: Record<string, unknown>;
  cooldown_seconds: number;
  cooldown_minutes: number;
  trigger_count: number;
  last_triggered_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateAutomationRuleData {
  greenhouse: string;
  name?: string;
  description?: string;
  metric: string;
  operator: string;
  threshold: number;
  action: string;
  trigger_type?: string;
  trigger_conditions?: Record<string, unknown>;
  action_type?: string;
  action_config?: Record<string, unknown>;
  cooldown_minutes?: number;
  is_active?: boolean;
}

export const METRIC_LABELS: Record<string, string> = {
  temperature: "Température",
  ph: "pH",
  humidity: "Humidité air",
  soil_humidity: "Humidité sol",
  luminosity: "Luminosité",
  gas_state: "Gaz",
  water_level: "Niveau d'eau",
};

export const OPERATOR_LABELS: Record<string, string> = {
  "<": "<",
  "<=": "<=",
  ">": ">",
  ">=": ">=",
  "==": "==",
};

export const ACTION_LABELS: Record<string, string> = {
  start_pump: "Démarrer pompe",
  stop_pump: "Arrêter pompe",
  start_fan: "Démarrer ventilateur",
  stop_fan: "Arrêter ventilateur",
  turn_light_on: "Allumer éclairage",
  turn_light_off: "Éteindre éclairage",
  send_alert: "Envoyer alerte",
};

export const TRIGGER_TYPE_LABELS: Record<string, string> = {
  sensor_threshold: "Seuil capteur",
  time_schedule: "Programmation horaire",
  crop_stage: "Stade de culture",
};

export const ACTION_TYPE_LABELS: Record<string, string> = {
  actuator_control: "Contrôle actionneur",
  send_alert: "Envoyer alerte",
  adjust_settings: "Ajuster consignes",
};

export async function getAutomationRules(): Promise<AutomationRule[]> {
  return fetchWithAuth(`${API_BASE_URL}/api/rules/`);
}

export async function createAutomationRule(data: CreateAutomationRuleData): Promise<AutomationRule> {
  return fetchWithAuth(`${API_BASE_URL}/api/rules/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateAutomationRule(id: string, data: Partial<CreateAutomationRuleData>): Promise<AutomationRule> {
  return fetchWithAuth(`${API_BASE_URL}/api/rules/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteAutomationRule(id: string): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/api/rules/${id}/`, {
    method: "DELETE",
  });
}

export interface Culture {
  id: string;
  greenhouse: string;
  greenhouse_name: string;
  name: string;
  variety: string;
  category: "legumes" | "fruits" | "herbes" | "fleurs" | "plants";
  category_display: string;
  zone: string;
  quantity: number | null;
  health_score: number | null;
  notes: string;
  planted_at: string | null;
  estimated_harvest_date: string | null;
  status: "planned" | "seedling" | "growing" | "flowering" | "maturation" | "harvested" | "finished";
  status_display: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCultureData {
  greenhouse: string;
  name: string;
  variety?: string;
  category?: string;
  zone?: string;
  quantity?: number | null;
  health_score?: number | null;
  notes?: string;
  planted_at?: string;
  estimated_harvest_date?: string;
  status?: string;
}

export const CULTURE_STATUS_LABELS: Record<string, string> = {
  planned: "Planifiée",
  seedling: "Semis",
  growing: "Croissance",
  flowering: "Floraison",
  maturation: "Maturation",
  harvested: "Récoltée",
  finished: "Terminée",
};

export const CULTURE_CATEGORY_LABELS: Record<string, string> = {
  legumes: "Légumes",
  fruits: "Fruits",
  herbes: "Herbes aromatiques",
  fleurs: "Fleurs",
  plants: "Plants",
};

export async function getCultures(greenhouseId?: string): Promise<Culture[]> {
  const query = greenhouseId ? `?greenhouse_id=${encodeURIComponent(greenhouseId)}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/cultures/${query}`);
}

export async function createCulture(data: CreateCultureData): Promise<Culture> {
  return fetchWithAuth(`${API_BASE_URL}/api/cultures/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCulture(id: string, data: Partial<CreateCultureData>): Promise<Culture> {
  return fetchWithAuth(`${API_BASE_URL}/api/cultures/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteCulture(id: string): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/api/cultures/${id}/`, {
    method: "DELETE",
  });
}

export interface GreenhouseWithReading {
  id: string;
  name: string;
  greenhouse_type: string;
  greenhouse_type_display: string;
  status: string;
  status_display: string;
  surface: number | null;
  city: string;
  country: string;
  location: string;
  is_active: boolean;
  latest_reading: {
    temperature: number | null;
    humidity: number | null;
    soil_humidity: number | null;
    luminosity: number | null;
    created_at: string;
  } | null;
}

export interface DashboardAlert {
  title: string;
  message: string;
  type: "info" | "warning" | "error" | "success";
  greenhouse_id: string;
}

export interface DashboardStats {
  active_greenhouses: number;
  cultures_en_cours: number;
  alertes_critiques: number;
  automatisations_actives: number;
  greenhouses: GreenhouseWithReading[];
  upcoming_harvests: Culture[];
  recent_readings: SensorReading[];
  active_alerts: DashboardAlert[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  return fetchWithAuth(`${API_BASE_URL}/api/dashboard/stats/`);
}

export type EquipmentType = "irrigation" | "ventilation" | "lighting" | "heating" | "cooling" | "shading" | "misting";
export type EquipmentMode = "manual" | "auto" | "scheduled";

export interface EquipmentScheduleData {
  id: string;
  equipment: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  intensity: number;
}

export interface Equipment {
  id: string;
  greenhouse: string;
  greenhouse_name: string;
  name: string;
  equipment_type: EquipmentType;
  equipment_type_display: string;
  mode: EquipmentMode;
  mode_display: string;
  intensity: number;
  is_on: boolean;
  schedules: EquipmentScheduleData[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateEquipmentData {
  greenhouse: string;
  name?: string;
  equipment_type: EquipmentType;
  mode?: EquipmentMode;
  intensity?: number;
  is_on?: boolean;
}

export const EQUIPMENT_TYPE_LABELS: Record<string, string> = {
  irrigation: "Arrosage",
  ventilation: "Ventilation",
  lighting: "Éclairage",
  heating: "Chauffage",
  cooling: "Refroidissement",
  shading: "Ombrage",
  misting: "Brumisation",
};

export const EQUIPMENT_MODE_LABELS: Record<string, string> = {
  manual: "Manuel",
  auto: "Automatique",
  scheduled: "Programmée",
};

export const DAY_LABELS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export async function getEquipmentSchedules(equipmentId?: string): Promise<EquipmentScheduleData[]> {
  const query = equipmentId ? `?equipment_id=${encodeURIComponent(equipmentId)}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/equipment-schedules/${query}`);
}

export async function createEquipmentSchedule(data: Partial<EquipmentScheduleData>): Promise<EquipmentScheduleData> {
  return fetchWithAuth(`${API_BASE_URL}/api/equipment-schedules/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function deleteEquipmentSchedule(id: string): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/api/equipment-schedules/${id}/`, {
    method: "DELETE",
  });
}

export async function getEquipment(greenhouseId?: string, type?: string): Promise<Equipment[]> {
  const params = new URLSearchParams();
  if (greenhouseId) params.set("greenhouse_id", greenhouseId);
  if (type) params.set("type", type);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/equipment/${query}`);
}

export async function createEquipment(data: CreateEquipmentData): Promise<Equipment> {
  return fetchWithAuth(`${API_BASE_URL}/api/equipment/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateEquipment(id: string, data: Partial<CreateEquipmentData & { mode?: string; intensity?: number; is_on?: boolean }>): Promise<Equipment> {
  return fetchWithAuth(`${API_BASE_URL}/api/equipment/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteEquipment(id: string): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/api/equipment/${id}/`, {
    method: "DELETE",
  });
}

export type AlertSeverity = "info" | "attention" | "critical" | "emergency";
export type AlertType = "temperature" | "humidity" | "soil" | "equipment" | "battery" | "connection";
export type AlertStatus = "active" | "in_progress" | "resolved";

export interface Alert {
  id: string;
  greenhouse: string;
  greenhouse_name: string;
  severity: AlertSeverity;
  severity_display: string;
  alert_type: AlertType;
  alert_type_display: string;
  title: string;
  message: string;
  metric: string;
  measured_value: number | null;
  threshold_value: number | null;
  operator: string;
  status: AlertStatus;
  status_display: string;
  auto_action: string;
  resolved_at: string | null;
  resolved_by: string;
  created_at: string;
  updated_at: string;
}

export const SEVERITY_LABELS: Record<string, string> = {
  info: "Info",
  attention: "Attention",
  critical: "Critique",
  emergency: "Urgence",
};

export const ALERT_TYPE_LABELS: Record<string, string> = {
  temperature: "Température",
  humidity: "Humidité",
  soil: "Sol",
  equipment: "Équipement",
  battery: "Batterie",
  connection: "Connexion",
};

export const ALERT_STATUS_LABELS: Record<string, string> = {
  active: "Active",
  in_progress: "En cours",
  resolved: "Résolue",
};

export async function getAlerts(params?: { status?: string; severity?: string; greenhouse_id?: string }): Promise<Alert[]> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.severity) searchParams.set("severity", params.severity);
  if (params?.greenhouse_id) searchParams.set("greenhouse_id", params.greenhouse_id);
  const query = searchParams.toString() ? `?${searchParams.toString()}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/alerts/${query}`);
}

export async function takeChargeAlert(id: string): Promise<Alert> {
  return fetchWithAuth(`${API_BASE_URL}/api/alerts/${id}/take_charge/`, { method: "POST" });
}

export async function resolveAlert(id: string): Promise<Alert> {
  return fetchWithAuth(`${API_BASE_URL}/api/alerts/${id}/resolve/`, { method: "POST" });
}

export interface ReportsData {
  evolution: {
    labels: string[];
    temperature: (number | null)[];
    humidity: (number | null)[];
    soil_humidity: (number | null)[];
  };
  optimal: {
    temp_min: number;
    temp_max: number;
  };
  equipment_usage: {
    labels: string[];
    values: number[];
  };
  alert_distribution: {
    labels: string[];
    values: number[];
  };
  culture_distribution: {
    labels: string[];
    values: number[];
  };
  indicators: {
    avg_temperature: number | null;
    avg_humidity: number | null;
    water_used: number;
    harvests: number;
  };
}

export async function getReports(greenhouseId?: string, period?: string): Promise<ReportsData> {
  const params = new URLSearchParams();
  if (greenhouseId) params.set("greenhouse_id", greenhouseId);
  if (period) params.set("period", period);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/dashboard/reports/${query}`);
}

export interface UserProfile {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  company: string;
  avatar: string;
  language: string;
  timezone: string;
  notifications: Record<string, boolean>;
}

export async function getProfile(): Promise<UserProfile> {
  return fetchWithAuth(`${API_BASE_URL}/api/users/profile/`);
}

export async function updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
  return fetchWithAuth(`${API_BASE_URL}/api/users/profile/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function changePassword(oldPassword: string, newPassword: string, newPassword2: string): Promise<{ detail: string }> {
  return fetchWithAuth(`${API_BASE_URL}/api/users/change-password/`, {
    method: "POST",
    body: JSON.stringify({ old_password: oldPassword, new_password: newPassword, new_password2: newPassword2 }),
  });
}

export async function deleteAccount(password: string): Promise<{ detail: string }> {
  return fetchWithAuth(`${API_BASE_URL}/api/users/delete-account/`, {
    method: "DELETE",
    body: JSON.stringify({ password }),
  });
}

/* ---- Admin ---- */
export interface AdminDashboardData {
  total_users: number;
  active_greenhouses: number;
  open_tickets: number;
  critical_alerts: number;
  greenhouses_by_type: Record<string, number>;
  tickets_by_priority: Record<string, number>;
  recent_tickets: {
    id: string;
    title: string;
    client: string;
    greenhouse: string;
    priority: string;
    status: string;
    created_at: string;
  }[];
  users_recent: {
    id: number;
    username: string;
    email: string;
    date_joined: string;
    greenhouses: number;
  }[];
}

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  return fetchWithAuth(`${API_BASE_URL}/api/admin/dashboard/`);
}

export interface AdminClient {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
  greenhouses_count: number;
  tickets_count: number;
}

export async function getAdminClients(search?: string): Promise<AdminClient[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/admin/clients/${query}`);
}

export interface AdminGreenhouse {
  id: string;
  name: string;
  owner: string;
  owner_id: number;
  greenhouse_type: string;
  status: string;
  city: string;
  country: string;
  surface: number | null;
  cultures_count: number;
  sensors_count: number;
  created_at: string;
}

export async function getAdminGreenhouses(search?: string, status?: string): Promise<AdminGreenhouse[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/admin/greenhouses/${query}`);
}

export interface AdminMaintenanceTicket {
  id: string;
  client: number;
  client_name: string;
  greenhouse: string | null;
  greenhouse_name: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  assigned_to: number | null;
  assigned_to_name: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function getAdminMaintenance(status?: string, priority?: string): Promise<AdminMaintenanceTicket[]> {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (priority) params.set("priority", priority);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchWithAuth(`${API_BASE_URL}/api/admin/maintenance/${query}`);
}

export async function updateAdminMaintenance(id: string, data: Partial<AdminMaintenanceTicket>): Promise<AdminMaintenanceTicket> {
  return fetchWithAuth(`${API_BASE_URL}/api/admin/maintenance/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export interface AdminPlatformSettings {
  id?: number;
  site_name: string;
  support_email: string;
  max_greenhouses_per_user: number;
  max_sensors_per_greenhouse: number;
  maintenance_contact: string;
  alert_auto_resolve_hours: number;
  enable_registration: boolean;
  api_rate_limit: number;
}

export async function getAdminSettings(): Promise<AdminPlatformSettings> {
  return fetchWithAuth(`${API_BASE_URL}/api/admin/settings/`);
}

export async function updateAdminSettings(data: Partial<AdminPlatformSettings>): Promise<AdminPlatformSettings> {
  return fetchWithAuth(`${API_BASE_URL}/api/admin/settings/`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}
