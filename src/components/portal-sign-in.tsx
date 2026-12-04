"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { canUsePortal, loginPortal, logoutPortal, portalSession, watchPortalSession } from "@/data/api/apiClient";
import { useQueryClient } from "@tanstack/react-query";
import type { PortalRole } from "@/data/api/types/base.type";

export function PortalSignIn({ role, children }: { role: PortalRole; children: ReactNode }) {
  const queryClient = useQueryClient();
  const activeUser = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const sync = () => {
      const session = portalSession();
      const userId = session?.user.id ?? null;
      if (activeUser.current !== userId) {
        queryClient.clear();
        activeUser.current = userId;
      }
      setSignedIn(canUsePortal(session, role));
      setReady(true);
    };
    sync();
    return watchPortalSession(sync);
  }, [queryClient, role]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      await loginPortal(String(fields.get("email")), String(fields.get("password")), role);
    } catch {
      setError("Đăng nhập thất bại. Kiểm tra email, mật khẩu và quyền của tài khoản.");
    } finally {
      setPending(false);
    }
  }

  if (!ready) return <p className="p-6" role="status">Đang kiểm tra phiên đăng nhập…</p>;
  if (signedIn) return <>
    {children}
    <div className="px-6 pb-24 text-center">
      <button type="button" className="rounded border px-4 py-2" onClick={() => void logoutPortal()}>
        Đăng xuất
      </button>
    </div>
  </>;
  return (
    <main className="mx-auto mt-16 max-w-md px-6">
      <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-white p-6 text-[#153f30]">
        <h1 className="text-xl font-bold">Đăng nhập {role === "farmer" ? "nhà vườn" : "quản trị"}</h1>
        <label className="grid gap-1">Email
          <input name="email" type="email" autoComplete="username" required className="rounded border p-2" />
        </label>
        <label className="grid gap-1">Mật khẩu
          <input name="password" type="password" autoComplete="current-password" required className="rounded border p-2" />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={pending} className="rounded bg-[#153f30] p-2 text-white">
          {pending ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>
    </main>
  );
}
