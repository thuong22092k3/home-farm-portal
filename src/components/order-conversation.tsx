"use client";

import { RequiredMark } from "@/components/form-feedback";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiClient, portalHeaders } from "@/data/api/apiClient";

type Message = { id: string; senderId: string; content: string; createdAt: string };

export function OrderConversation({ orderId, viewerId }: { orderId: string; viewerId?: string }) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const endpoint = `/orders/${encodeURIComponent(orderId)}/conversation`;
  const conversation = useQuery({
    queryKey: ["order-conversation", viewerId, orderId],
    queryFn: () => apiClient.get<Message[]>(endpoint, { headers: portalHeaders("farmer") }),
    enabled: open,
    refetchInterval: open ? 10_000 : false,
  });
  const send = useMutation({
    retry: false,
    mutationFn: () => apiClient.post(endpoint, { content: content.trim() }, { headers: portalHeaders("farmer") }),
    onSuccess: () => {
      setContent("");
      return conversation.refetch();
    },
  });

  return (
    <section className="mt-4 rounded-lg border border-[#d8e1d3] bg-white p-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="font-bold text-[#28654c] hover:underline">Trao đổi với khách</button>
      {open && <div className="mt-4 space-y-3">
        {conversation.isPending && <p role="status">Đang tải tin nhắn…</p>}
        {conversation.isError && <p role="alert">Không tải được hội thoại. <button type="button" className="underline" onClick={() => conversation.refetch()}>Thử lại</button></p>}
        {conversation.isSuccess && !conversation.data.length && <p>Chưa có trao đổi về đơn này.</p>}
        <ul className="max-h-64 space-y-2 overflow-auto text-sm">
          {conversation.data?.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((message) =>
            <li key={message.id} className="rounded bg-[#edf3e8] p-3">
              <p className="font-bold">{message.senderId === viewerId ? "Bạn" : "Khách hàng"}</p>
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            </li>)}
        </ul>
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); if (content.trim() && !send.isPending) send.mutate(); }}>
          <label className="block text-sm font-bold"><span>Tin nhắn<RequiredMark /></span>
            <textarea rows={3} value={content} onChange={(event) => setContent(event.target.value)}
              required maxLength={2000} disabled={send.isPending} className="mt-1 block w-full rounded border border-[#d8e1d3] p-2 font-normal" />
          </label>
          <button disabled={send.isPending} className="rounded-lg bg-[#153f30] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            {send.isPending ? "Đang gửi…" : "Gửi tin nhắn"}
          </button>
          {send.isError && <p role="alert">Không gửi được tin nhắn. Vui lòng thử lại.</p>}
        </form>
      </div>}
    </section>
  );
}
