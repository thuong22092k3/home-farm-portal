"use client";

import { RequiredMark } from "@/components/form-feedback";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Leaf, ShieldCheck } from "lucide-react";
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
    function sync(signedOut = false) {
      const session = portalSession(role);
      const userId = session?.user.id ?? null;
      if (activeUser.current !== userId) {
        queryClient.clear();
        activeUser.current = userId;
      }
      if (canUsePortal(session, role)) {
        setAuthorizedRole(role);
      } else {
        setAuthorizedRole(null);
        if (signedOut) {
          router.replace("/roles");
          return;
        }
        const next = encodeURIComponent(pathname + window.location.search);
        router.replace(`/login/${role}?next=${next}`);
      }
    }

    sync();
    return watchPortalSession(role, sync);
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
    if (canUsePortal(portalSession(role), role)) router.replace(destination);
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

  const inputClass = "w-full rounded-xl border border-[#c9d5ca] bg-white px-4 py-3.5 text-[#153f30] outline-none transition focus:border-[#347858] focus:ring-2 focus:ring-[#347858]/25";
  const title = role === "farmer" ? "Đăng nhập nhà vườn" : "Đăng nhập quản trị";
  return (
    <main className="grid min-h-svh bg-[#f8f8f0] text-[#153f30] lg:grid-cols-[minmax(0,1fr)_minmax(28rem,0.85fr)]">
      <aside className="relative hidden overflow-hidden bg-[#153f30] lg:block" aria-hidden="true">
        <Image src="/images/orchard-farmer.jpg" alt="" fill sizes="55vw" preload
          className="object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a2119]/90 via-[#0a2119]/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white xl:p-16">
          <p className="max-w-xl text-4xl font-extrabold tracking-tight xl:text-6xl">Trang Trại Tại Nhà</p>
        </div>
      </aside>

      <section className="flex min-w-0 flex-col px-6 py-7 sm:px-12 lg:px-14 xl:px-20">
        <div className="mx-auto w-full max-w-md">
          <Link href="/roles" className="inline-flex items-center gap-2 rounded text-sm font-semibold text-[#35684e] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
            <ArrowLeft aria-hidden="true" className="size-4" />
            Chọn vai trò
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10 sm:py-14">
          <div className="mb-7 flex items-center gap-3 font-bold">
            <Image src="/avt.png" width={40} height={40} alt="" className="rounded-xl" />
            Trang Trại Tại Nhà
          </div>
          <div className="border-t border-[#dbe3d5] pt-8">
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
            <p className="mt-3 flex items-center gap-2 text-sm leading-relaxed text-[#53685d]">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-[#347858]" />
              {role === "farmer" ? "Quản lý lô trồng, đơn nhận nuôi và nhật ký chăm sóc." : "Quản lý tài khoản, phê duyệt và theo dõi đơn hàng."}
            </p>

            <form onSubmit={submit} className="mt-8 grid gap-5" aria-busy={pending}>
              <label className="grid gap-2 text-sm font-semibold">
                <span>Email<RequiredMark /></span>
                <input name="email" type="email" autoComplete="username" required className={inputClass} />
              </label>
              <div className="grid gap-2 text-sm font-semibold">
                <label htmlFor="portal-password">Mật khẩu<RequiredMark /></label>
                <div className="relative">
                  <input id="portal-password" name="password" type={showPassword ? "text" : "password"}
                    autoComplete="current-password" required className={`${inputClass} pr-12`} />
                  <button type="button" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-[#466657] focus-visible:outline-2">
                    {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                  </button>
                </div>
              </div>
              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">{error}</p>}
              <button type="submit" disabled={pending} className="mt-1 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#153f30] px-4 py-3 font-bold text-white transition hover:bg-[#245b43] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60">
                {pending ? "Đang đăng nhập…" : "Đăng nhập"}
                {!pending && <ArrowRight aria-hidden="true" className="size-4" />}
              </button>
            </form>
            {role === "farmer" && (
              <Link href="/register/farmer" className="mt-3 flex min-h-12 items-center justify-center rounded-xl border border-[#9db7a2] px-4 py-3 text-sm font-bold text-[#153f30] hover:bg-[#eaf1e4]">
                Đăng ký nhà vườn hoặc HTX
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
