"use client";

import { usePathname, useRouter } from "next/navigation";
import { Eye, EyeOff, Leaf, ShieldCheck } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  canUsePortal, loginPortal, portalSession, watchPortalSession,
} from "@/data/api/apiClient";
import type { PortalRole } from "@/data/api/types/base.type";

export function PortalAuthGate({ role, children }: { role: PortalRole; children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const activeUser = useRef<string | null>(null);
  const [authorizedRole, setAuthorizedRole] = useState<PortalRole | null>(null);

  useEffect(() => {
    function sync() {
      const session = portalSession();
      const userId = session?.user.id ?? null;
      if (activeUser.current !== userId) {
        queryClient.clear();
        activeUser.current = userId;
      }
      if (canUsePortal(session, role)) {
        setAuthorizedRole(role);
      } else {
        setAuthorizedRole(null);
        const next = encodeURIComponent(pathname + window.location.search);
        router.replace(`/login/${role}?next=${next}`);
      }
    }

    sync();
    return watchPortalSession(sync);
  }, [pathname, queryClient, role, router]);

  if (authorizedRole !== role)
    return <p className="p-6 text-sm" role="status">Đang kiểm tra phiên đăng nhập…</p>;

  return <>{children}</>;
}

export function PortalSignIn({ role, destination }: { role: PortalRole; destination: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const Icon = role === "farmer" ? Leaf : ShieldCheck;

  useEffect(() => {
    if (canUsePortal(portalSession(), role)) router.replace(destination);
  }, [destination, role, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      await loginPortal(String(fields.get("email")).trim(), String(fields.get("password")), role);
      queryClient.clear();
      router.replace(destination);
    } catch {
      setError("Đăng nhập thất bại. Kiểm tra email, mật khẩu và vai trò của tài khoản.");
    } finally {
      setPending(false);
    }
  }

  const inputClass = "w-full rounded-lg border border-[#cbd7cf] bg-white px-3.5 py-3 outline-none focus:border-[#367956] focus:ring-2 focus:ring-[#367956]/20";
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12 text-[#153f30]">
      <section className="w-full max-w-md">
        <div className="rounded-2xl border border-[#d7e1d5] bg-white p-6 shadow-sm sm:p-9">
          <span className="mb-5 grid size-11 place-items-center rounded-xl bg-[#e6efd6]">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight">
            Đăng nhập {role === "farmer" ? "nhà vườn" : "quản trị"}
          </h1>
          <form onSubmit={submit} className="mt-7 grid gap-5">
            <label className="grid gap-2 text-sm font-medium">
              Email
              <input name="email" type="email" autoComplete="username" required className={inputClass} />
            </label>
            <div className="grid gap-2 text-sm font-medium">
              <label htmlFor="portal-password">Mật khẩu</label>
              <div className="relative">
                <input id="portal-password" name="password" type={showPassword ? "text" : "password"}
                  autoComplete="current-password" required className={`${inputClass} pr-12`} />
                <button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg">
                  {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={pending} className="rounded-lg bg-[#153f30] p-3 font-semibold text-white disabled:opacity-60">
              {pending ? "Đang đăng nhập…" : "Đăng nhập"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
