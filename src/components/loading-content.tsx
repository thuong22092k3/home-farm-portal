import { SkeletonCard } from "@/components/app-skeleton/skeleton-presets";

export function LoadingContent({ label = "Đang tải dữ liệu…" }: { label?: string }) {
  return (
    <div className="mx-auto my-5 max-w-6xl space-y-3" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3 motion-reduce:[&_[data-slot=skeleton]]:animate-none">
        <SkeletonCard className="bg-white/60" />
        <SkeletonCard className="bg-white/60" />
      </div>
    </div>
  );
}
