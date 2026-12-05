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
const sessionKey = (role: PortalRole) => `homefarm-${role}-session`;
const refreshing = new Map<PortalRole, { token: string; promise: Promise<Tokens> }>();
const currentRole = (): PortalRole =>
  typeof window !== "undefined" && /^(?:\/admin(?:\/|$)|\/login\/admin(?:\/|$))/.test(window.location.pathname)
    ? "admin" : "farmer";
type ScopedConfig = NonNullable<AxiosError["config"]> & { portalRole?: PortalRole; retried?: boolean };

export function portalSession(role = currentRole()): PortalSession | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(sessionStorage.getItem(sessionKey(role)) ?? "null");
  } catch {
    return null;
  }
}

function saveSession(role: PortalRole, session: PortalSession | null, signedOut = false) {
  if (session) sessionStorage.setItem(sessionKey(role), JSON.stringify(session));
  else sessionStorage.removeItem(sessionKey(role));
  window.dispatchEvent(new CustomEvent<boolean>(sessionKey(role), { detail: signedOut }));
}

export function watchPortalSession(role: PortalRole, listener: (signedOut: boolean) => void) {
  const onChange = (event: Event) =>
    listener(event instanceof CustomEvent && event.detail === true);
  window.addEventListener(sessionKey(role), onChange);
  return () => window.removeEventListener(sessionKey(role), onChange);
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
    { email, password, role: role === "admin" ? "ADMIN" : "FARMER" },
    { timeout: 8000 },
  );
  const session = response.data.data;
  if (!canUsePortal(session, role))
    throw new Error("Tài khoản không có quyền truy cập trang này.");
  saveSession(role, session);
}

export async function logoutPortal() {
  const role = currentRole();
  const session = portalSession(role);
  const active = refreshing.get(role);
  const inFlight = session && active?.token === session.refreshToken ? active?.promise : undefined;
  saveSession(role, null, true);
  if (session) {
    const latest = await inFlight?.catch(() => undefined);
    await axios
      .post(
        `${API_BASE_URL}/auth/logout`,
        {
          refreshToken: latest?.refreshToken ?? session.refreshToken,
        },
        { timeout: 8000 },
      )
      .catch(() => undefined);
  }
}

client.interceptors.request.use((config) => {
  const scoped = config as ScopedConfig;
  const header = config.headers[PORTAL_ROLE_HEADER];
  const role = scoped.portalRole ?? (header === "admin" || header === "farmer" ? header : currentRole());
  scoped.portalRole = role;
  const session = portalSession(role);
  if (session) config.headers.Authorization = `Bearer ${session.accessToken}`;
  else delete config.headers.Authorization;
  delete config.headers[PORTAL_ROLE_HEADER];
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; detail?: string }>) => {
    const config = error.config as ScopedConfig | undefined;
    const role = config?.portalRole ?? currentRole();
    const session = portalSession(role);
    if (error.response?.status === 401 && config && !config.retried && session) {
      config.retried = true;
      if (config.headers.Authorization !== `Bearer ${session.accessToken}`) return client(config);
      let active = refreshing.get(role);
      if (active?.token !== session.refreshToken) {
        const token = session.refreshToken;
        const promise = axios.post<{ data: Tokens }>(
          `${API_BASE_URL}/auth/refresh`, { refreshToken: token }, { timeout: 8000 },
        ).then(({ data }) => {
          if (portalSession(role)?.refreshToken === token)
            saveSession(role, { ...session, ...data.data });
          return data.data;
        }).catch((error: unknown) => {
          if (portalSession(role)?.refreshToken === token) saveSession(role, null);
          throw error;
        }).finally(() => {
          if (refreshing.get(role)?.token === token) refreshing.delete(role);
        });
        active = { token, promise };
        refreshing.set(role, active);
      }
      try {
        await active.promise;
        if (portalSession(role)?.user.id === session.user.id) return client(config);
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
