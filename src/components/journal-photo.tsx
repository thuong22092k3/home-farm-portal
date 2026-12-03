"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";

export function JournalPhoto({ src, thumbnail = false, alt = "Ảnh nhật ký" }: { src: string; thumbnail?: boolean; alt?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={thumbnail ? "grid size-14 shrink-0 place-items-center rounded-lg bg-[#edf3e6]" : "flex items-center gap-2 rounded-lg bg-[#edf3e6] p-4 text-sm text-[#52675b]"}>
        <ImageOff aria-hidden="true" className="size-5 shrink-0" />
        <span className={thumbnail ? "sr-only" : undefined}>Ảnh hiện không tải được.</span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Private media may redirect to a signed S3 URL.
    <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={thumbnail ? "size-14 shrink-0 rounded-lg object-cover" : "max-h-[32rem] w-full rounded-lg bg-[#edf3e6] object-contain"} />
  );
}
