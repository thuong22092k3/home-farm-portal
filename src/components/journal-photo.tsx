"use client";

import { useRef, useState, type PointerEvent } from "react";
import { ImageOff, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function JournalPhoto({ src, thumbnail = false, alt = "Ảnh nhật ký" }: { src: string; thumbnail?: boolean; alt?: string }) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    event.currentTarget.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
    event.currentTarget.scrollTop = drag.current.top - (event.clientY - drag.current.y);
  }
  if (failed) {
    return (
      <div className={thumbnail ? "grid size-14 shrink-0 place-items-center rounded-lg bg-[#edf3e6]" : "flex items-center gap-2 rounded-lg bg-[#edf3e6] p-4 text-sm text-[#52675b]"}>
        <ImageOff aria-hidden="true" className="size-5 shrink-0" />
        <span className={thumbnail ? "sr-only" : undefined}>Ảnh hiện không tải được.</span>
      </div>
    );
  }
  return (
    <>
      <button type="button" onClick={() => { setZoom(1); setOpen(true); }} aria-label="Mở ảnh và phóng to"
        className={thumbnail ? "block rounded-lg focus-visible:outline-2 focus-visible:outline-[#28654c]" : "block max-w-full rounded-lg focus-visible:outline-2 focus-visible:outline-[#28654c]"}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Private media may redirect to a signed S3 URL. */}
        <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={thumbnail ? "size-14 shrink-0 rounded-lg object-cover" : "max-h-[32rem] w-full rounded-lg bg-[#edf3e6] object-contain"} />
        {!thumbnail && <span className="mt-1 block text-left text-xs font-semibold text-[#28654c]">Bấm ảnh để xem phóng to</span>}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton className="!max-h-[94dvh] !max-w-[96vw] grid-rows-[auto_auto_minmax(0,1fr)] gap-3 overflow-hidden p-3 sm:!max-w-[96vw]">
          <DialogTitle className="min-w-0 pr-10 text-sm">{alt}</DialogTitle>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Thu nhỏ ảnh" disabled={zoom <= 0.5} onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))} className="rounded-md border p-2 disabled:opacity-40"><ZoomOut className="size-4" /></button>
            <span className="min-w-14 text-center text-xs">{Math.round(zoom * 100)}%</span>
            <button type="button" aria-label="Phóng to ảnh" disabled={zoom >= 3} onClick={() => setZoom((value) => Math.min(3, value + 0.25))} className="rounded-md border p-2 disabled:opacity-40"><ZoomIn className="size-4" /></button>
            <button type="button" onClick={() => setZoom(1)} className="ml-1 inline-flex items-center gap-1 rounded-md border px-2 py-2 text-xs"><RotateCcw className="size-3" /> Đặt lại</button>
          </div>
          <div className="min-h-0 min-w-0 cursor-grab overflow-auto rounded-md bg-black/5 p-2 active:cursor-grabbing" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- S3-hosted journal image. */}
            <img src={src} alt={alt} draggable={false} referrerPolicy="no-referrer" className="mx-auto h-auto max-w-none origin-top select-none transition-[width]" style={{ width: `${zoom * 100}%` }} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
