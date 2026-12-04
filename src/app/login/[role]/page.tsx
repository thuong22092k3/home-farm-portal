import { notFound } from "next/navigation";
import { PortalSignIn } from "@/components/portal-sign-in";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ role: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { role } = await params;
  if (role !== "farmer" && role !== "admin") notFound();

  const { next } = await searchParams;
  let destination = role === "admin" ? "/admin" : "/dashboard";
  const origin = "https://portal.local";
  if (typeof next === "string" && next.startsWith("/") && URL.canParse(next, origin)) {
    const url = new URL(next, origin);
    const admin = url.pathname === "/admin" || url.pathname.startsWith("/admin/");
    const farmer = /^\/(dashboard|journal|orders|rentals|trees|iot|harvest|livestream|ai|wallet|reports)(?:\/|$)/.test(url.pathname);
    if (url.origin === origin && (role === "admin" ? admin : farmer))
      destination = url.pathname + url.search;
  }

  return <PortalSignIn role={role} destination={destination} />;
}
