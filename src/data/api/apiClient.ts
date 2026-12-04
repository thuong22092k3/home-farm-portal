import axios, { type AxiosError, type AxiosRequestConfig } from "axios";
import { PORTAL_ROLE_HEADER } from "@/lib/constants/auth.constant";
import type { PortalRole } from "@/data/api/types/base.type";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_HOME_FARM_API_URL ??
  "https://home-farm-api.vercel.app/api/v1";

export type ApiErrorResponse = {
  status: number;
  message: string;
  detail?: string;
};

const client = axios.create({ baseURL: API_BASE_URL, timeout: 8000 });

type Tokens = { accessToken: string; refreshToken: string };
type PortalSession = Tokens & { user: { id: string; role: string } };
const SESSION_KEY = "home-farm-portal-session";
let refreshing: Promise<Tokens> | undefined;

export function portalSession(): PortalSession | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
}

function saveSession(session: PortalSession | null) {
  if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else sessionStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_KEY));
}

export function watchPortalSession(listener: () => void) {
  window.addEventListener(SESSION_KEY, listener);
  return () => window.removeEventListener(SESSION_KEY, listener);
}

export function canUsePortal(session: PortalSession | null, role: PortalRole) {
  return role === "farmer"
    ? session?.user.role === "FARMER"
    : session?.user.role === "ADMIN" || session?.user.role === "SUPER_ADMIN";
}

export async function loginPortal(
  email: string,
  password: string,
  role: PortalRole,
) {
  const response = await axios.post<{ data: PortalSession }>(
    `${API_BASE_URL}/auth/login`,
    { email, password },
    { timeout: 8000 },
  );
  const session = response.data.data;
  if (!canUsePortal(session, role))
    throw new Error("Tài khoản không có quyền truy cập trang này.");
  saveSession(session);
}

export async function logoutPortal() {
  if (refreshing) await refreshing.catch(() => undefined);
  const session = portalSession();
  saveSession(null);
  if (session) {
    await axios
      .post(
        `${API_BASE_URL}/auth/logout`,
        {
          refreshToken: session.refreshToken,
        },
        { timeout: 8000 },
      )
      .catch(() => undefined);
  }
}

client.interceptors.request.use((config) => {
  const session = portalSession();
  if (session) config.headers.Authorization = `Bearer ${session.accessToken}`;
  delete config.headers[PORTAL_ROLE_HEADER];
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; detail?: string }>) => {
    const config = error.config as
      | (NonNullable<AxiosError["config"]> & { retried?: boolean })
      | undefined;
    const session = portalSession();
    if (
      error.response?.status === 401 &&
      config &&
      !config.retried &&
      session
    ) {
      config.retried = true;
      if (config.headers.Authorization !== `Bearer ${session.accessToken}`)
        return client(config);
      refreshing ??= axios
        .post<{ data: Tokens }>(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken: session.refreshToken },
          { timeout: 8000 },
        )
        .then((response) => {
          const tokens = response.data.data;
          if (portalSession()?.refreshToken === session.refreshToken) {
            saveSession({ ...session, ...tokens });
          }
          return tokens;
        })
        .catch((refreshError: unknown) => {
          if (portalSession()?.refreshToken === session.refreshToken)
            saveSession(null);
          throw refreshError;
        })
        .finally(() => {
          refreshing = undefined;
        });
      try {
        await refreshing;
        if (portalSession()) return client(config);
      } catch {
        // Report the original unauthorized response.
      }
    }
    return Promise.reject({
      status: error.response?.status ?? 500,
      message:
        error.response?.data?.message ??
        error.message ??
        "Không thể kết nối Home Farm API",
      detail: error.response?.data?.detail,
    } satisfies ApiErrorResponse);
  },
);

export const apiClient = {
  get: <T>(url: string, config?: AxiosRequestConfig): Promise<T> =>
    client.get<T>(url, config).then((response) => response.data),
  post: <T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> =>
    client.post<T>(url, data, config).then((response) => response.data),
  patch: <T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> =>
    client.patch<T>(url, data, config).then((response) => response.data),
};

export const portalHeaders = (role: PortalRole) => ({
  [PORTAL_ROLE_HEADER]: role,
});
