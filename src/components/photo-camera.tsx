"use client";

import { useEffect, useRef, useState } from "react";

export function PhotoCamera({ onCapture, onClose }: { onCapture: (file: File) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const mounted = useRef(false);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    let stream: MediaStream | undefined;
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (cancelled || !video.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.current.srcObject = stream;
      } catch {
        if (!cancelled) setError("Không mở được camera. Hãy cấp quyền camera hoặc chọn tệp có sẵn.");
      }
    }
    void start();
    return () => {
      cancelled = true;
      mounted.current = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function capture() {
    const frame = video.current;
    if (!frame?.videoWidth || capturing) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(frame.videoWidth, frame.videoHeight));
    canvas.width = Math.round(frame.videoWidth * scale);
    canvas.height = Math.round(frame.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Không thể chụp ảnh. Hãy thử chọn tệp có sẵn.");
      return;
    }
    setCapturing(true);
    context.drawImage(frame, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!mounted.current) return;
      setCapturing(false);
      if (blob) onCapture(new File([blob], `anh-chup-${Date.now()}.jpg`, { type: "image/jpeg" }));
      else setError("Không lưu được ảnh vừa chụp. Hãy thử lại.");
    }, "image/jpeg", 0.85);
  }

  return <div className="space-y-2">
    <video ref={video} autoPlay playsInline muted onPlaying={() => setReady(true)} className={error ? "hidden" : "max-h-72 w-full rounded-lg bg-black object-contain"} aria-label="Hình ảnh từ camera" />
    {!ready && !error && <p role="status">Đang mở camera…</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex gap-4 text-sm font-bold">
      <button type="button" onClick={capture} disabled={!ready || capturing || Boolean(error)} className="disabled:opacity-50">Chụp</button>
      <button type="button" onClick={onClose}>Đóng camera</button>
    </div>
  </div>;
}
