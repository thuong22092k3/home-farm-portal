import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Leaf, ShieldCheck } from "lucide-react";

export default function RoleSelectionPage() {
  return <main className="relative min-h-screen overflow-hidden bg-[#f4f3eb] px-4 py-8 sm:px-8">
    <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(20,63,48,.1)_1px,transparent_1px),linear-gradient(90deg,rgba(20,63,48,.1)_1px,transparent_1px)] [background-size:36px_36px]" />
    <div className="relative mx-auto flex min-h-[calc(100vh-64px)] max-w-6xl flex-col">
      <header className="flex items-center gap-3"><span className="grid size-11 place-items-center overflow-hidden rounded-lg bg-white shadow-sm"><Image src="/avt.png" width={44} height={44} alt="Trang Trại Tại Nhà" className="size-full object-cover" /></span><div><p className="font-black tracking-[-.035em] text-[#153f30]">Trang Trại Tại Nhà</p><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#65806f]">Cổng vận hành</p></div></header>
      <section className="my-auto py-12"><div className="max-w-2xl"><p className="text-[10px] font-black uppercase tracking-[.22em] text-[#4f7a60]">Chọn không gian làm việc</p><h1 className="mt-4 text-5xl font-black leading-[.92] tracking-[-.065em] text-[#153f30] sm:text-7xl">Bạn đang làm việc<br/><span className="text-[#789653]">với vai trò nào?</span></h1><p className="mt-5 max-w-xl text-sm leading-6 text-[#6c7c73]">Mỗi vai trò có luồng công việc và quyền truy cập riêng.</p></div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <article className="relative min-h-[250px] overflow-hidden rounded-xl bg-[#153f30] p-6 text-white sm:p-8">
            <Image src="/images/orchard-farmer.jpg" fill sizes="(max-width:768px) 100vw,50vw" alt="" className="object-cover opacity-25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#102f25] via-[#153f30]/45 to-transparent" />
            <div className="relative flex h-full min-h-[190px] flex-col">
              <span className="grid size-11 place-items-center rounded-lg bg-[#d8eea9] text-[#153f30]"><Leaf aria-hidden="true" className="size-5" /></span>
              <div className="mt-auto pt-5">
                <h2 className="text-2xl font-black tracking-[-.04em]">Nhà vườn và HTX</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-white/80">Quản lý vườn, lô trồng, nhật ký chăm sóc, thu hoạch và giải ngân.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/register/farmer" className="inline-flex items-center justify-center rounded-lg bg-[#d8eea9] px-4 py-2.5 text-sm font-bold text-[#153f30] hover:bg-[#e7f4ca]">Đăng ký đối tác</Link>
                  <Link href="/login/farmer" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/55 px-4 py-2.5 text-sm font-bold hover:bg-white/10">Đăng nhập <ArrowRight aria-hidden="true" className="size-4" /></Link>
                </div>
              </div>
            </div>
          </article>
          <Link href="/login/admin" className="group min-h-[250px] rounded-xl border border-[#183f31]/15 bg-white/80 p-6 text-[#153f30] shadow-[0_12px_40px_rgba(20,63,48,.07)] backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-[#789653]/50 hover:shadow-[0_18px_50px_rgba(20,63,48,.12)] sm:p-8"><div className="flex h-full min-h-[190px] flex-col"><span className="grid size-11 place-items-center rounded-lg bg-[#153f30] text-[#d8eea9]"><ShieldCheck className="size-5" /></span><div className="mt-auto"><p className="text-2xl font-black tracking-[-.04em]">Admin Console</p><p className="mt-2 max-w-sm text-sm leading-6 text-[#6b7b72]">Điều hành người dùng, đối tác, phê duyệt, QA/QC, tài chính và hệ thống.</p><span className="mt-5 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.12em] text-[#4f7a60]">Vào quản trị <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span></div></div></Link>
        </div>
      </section>
      <footer className="flex items-center justify-between border-t border-[#183f31]/12 pt-5 text-[10px] font-bold uppercase tracking-[.13em] text-[#7a8880]"><span>Phiên bản demo 2026</span><span>Vai trò được phân quyền độc lập</span></footer>
    </div>
  </main>;
}
