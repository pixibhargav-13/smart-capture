// Client for this site's own API routes (src/app/api)

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `API error ${res.status}`);
  }
  return res.json();
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  assignedMachines: string[];
  createdAt: string;
}

export interface Machine {
  id: string;
  name: string;
  type: string;
  locationId: string | null;
  operatorId: string | null;
  status: "active" | "idle" | "maintenance";
  lastUpdate: string;
  createdAt: string;
}

export interface Location {
  id: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface ProductionEntry {
  id: string;
  machineId: string;
  machineName: string;
  operatorName: string;
  capturedAt: string;
  partsCount: number | null;
  partGoal?: number | null;
  cycleTimeSeconds?: number | null;
  cycleTime?: string | null;
  runTime?: string | null;
  programTime?: string | null;
  programRemainder?: string | null;
  programProgressPercent?: number | null;
  programNumber?: string | null;
  toolNumber?: string | null;
  axisPositions: { axis: string; value: string }[];
  machineCoordinates?: { axis: string; value: string }[];
  distToGo?: { axis: string; value: string }[];
  spindleSpeed?: string | null;
  spindleSpeedSet?: string | null;
  feedRate?: string | null;
  machineMode?: string | null;
  warnings?: string | null;
  displayReadable: boolean;
  ocrData?: string | null;
  captureImage?: string | null;
  createdAt: string;
}

export interface Settings {
  captureIntervalMinutes: number;
  captureWindowMinutes: number;
  companyName: string;
}

export const employeesApi = {
  getAll: () => request<Employee[]>("/api/employees"),
  create: (data: Omit<Employee, "id" | "createdAt">) =>
    request<Employee>("/api/employees", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Employee>) =>
    request<Employee>(`/api/employees/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ message: string }>(`/api/employees/${id}`, { method: "DELETE" }),
};

export const machinesApi = {
  getAll: () => request<Machine[]>("/api/machines"),
  create: (data: Omit<Machine, "id" | "createdAt">) =>
    request<Machine>("/api/machines", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Machine>) =>
    request<Machine>(`/api/machines/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ message: string }>(`/api/machines/${id}`, { method: "DELETE" }),
};

export const locationsApi = {
  getAll: () => request<Location[]>("/api/locations"),
  create: (data: Omit<Location, "id" | "createdAt">) =>
    request<Location>("/api/locations", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Location>) =>
    request<Location>(`/api/locations/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ message: string }>(`/api/locations/${id}`, { method: "DELETE" }),
};

export const productionApi = {
  getAll: ({ limit }: { limit: number }) =>
    request<{ entries: ProductionEntry[] }>(`/api/production?limit=${limit}`),
  create: (data: Omit<ProductionEntry, "id" | "createdAt">) =>
    request<ProductionEntry>("/api/production", { method: "POST", body: JSON.stringify(data) }),
};

export const settingsApi = {
  get: () => request<Settings>("/api/settings"),
  update: (data: Partial<Settings>) =>
    request<Settings>("/api/settings", { method: "PUT", body: JSON.stringify(data) }),
};
