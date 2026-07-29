export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const TOKEN_KEY = "gestion-deudores:token";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type ManejadorNoAutorizado = () => void;
let manejadorNoAutorizado: ManejadorNoAutorizado | null = null;

export function registrarManejadorNoAutorizado(handler: ManejadorNoAutorizado): void {
  manejadorNoAutorizado = handler;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

function construirHeaders(body: unknown): Headers {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

async function extraerMensajeError(res: Response): Promise<string> {
  try {
    const data: unknown = await res.json();
    const mensaje = (data as { message?: string | string[] })?.message;
    if (Array.isArray(mensaje)) return mensaje.join(", ");
    if (typeof mensaje === "string") return mensaje;
  } catch {
    /* respuesta sin cuerpo JSON */
  }
  return `Error ${res.status}`;
}

async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: construirHeaders(body),
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });

  if (res.status === 401) {
    clearToken();
    manejadorNoAutorizado?.();
  }

  if (!res.ok) {
    throw new ApiError(res.status, await extraerMensajeError(res));
  }

  if (res.status === 204) return undefined as T;

  const texto = await res.text();
  return (texto ? JSON.parse(texto) : undefined) as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, "GET");
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, "POST", body);
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, "PUT", body);
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, "PATCH", body);
}

export function apiDelete<T>(path: string): Promise<T> {
  return request<T>(path, "DELETE");
}

export async function apiDownload(path: string): Promise<Blob> {
  const res = await fetch(`${API_URL}${path}`, { headers: construirHeaders(undefined) });

  if (res.status === 401) {
    clearToken();
    manejadorNoAutorizado?.();
  }

  if (!res.ok) {
    throw new ApiError(res.status, await extraerMensajeError(res));
  }

  return res.blob();
}

export function descargarBlob(blob: Blob, nombreArchivo: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nombreArchivo;
  link.click();
  URL.revokeObjectURL(url);
}

export function construirQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const usp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      usp.set(key, String(value));
    }
  }
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}
