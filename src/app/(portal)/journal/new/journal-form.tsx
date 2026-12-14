"use client";

import { RequiredMark } from "@/components/form-feedback";
import { PhotoCamera } from "@/components/photo-camera";
import { LoadingContent } from "@/components/loading-content";

import Link from "next/link";
import { ArrowLeft, Camera, Save, Upload, WifiOff } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  createFarmerJournalAPI,
  uploadJournalMedia,
} from "@/data/api/farmer-journal/farmer-journal.api";
import {
  getFarmerOrderAPI,
  getFarmerOrdersAPI,
} from "@/data/api/farmer-orders/farmer-orders.api";
import {
  getFarmerPlotAPI,
  getFarmerPlotsAPI,
} from "@/data/api/farmer-plots/farmer-plots.api";
import { useFarmerPlotsQuery } from "@/data/api/farmer-plots/farmer-plots.hooks";
import {
  growthStages,
  supportsFruitCount,
} from "@/data/api/farmer-journal/growth-stage";
import { QUERY_KEYS } from "@/lib/constants/query-keys.constant";

import { portalSession } from "@/data/api/apiClient";
import {
  readJournalDraft,
  removeJournalDraft,
  saveJournalDraft,
  journalDraftTimestamp,
  type JournalDraft,
} from "./journal-draft";

const inputClass =
  "mt-2 w-full rounded-lg border border-[#183f31]/20 bg-white ps-3 py-2.5 font-normal";

function compareTreeNames(
  a: { name?: string; id: string },
  b: { name?: string; id: string },
) {
  return (a.name ?? a.id).localeCompare(b.name ?? b.id, "vi", {
    numeric: true,
    sensitivity: "base",
  });
}

export function JournalForm({
  initialPlotId,
  orderId,
}: {
  initialPlotId?: string;
  orderId?: string;
}) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [camera, setCamera] = useState(false);
  const uploaded = useRef<{ file: File; url: string } | null>(null);
  const [draft, setDraft] = useState<JournalDraft>();
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [restored, setRestored] = useState(false);
  const [saving, setSaving] = useState(false);
  const [online, setOnline] = useState(true);
  const [draftError, setDraftError] = useState("");
  const draftKey = useRef<string | undefined>(undefined);
  const submitting = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const page = 1;
  const [plotId, setPlotId] = useState(initialPlotId ?? "");
  const [selectedOrderId, setSelectedOrderId] = useState(orderId ?? "");
  const activeOrderId = selectedOrderId || undefined;
  const appliedOrderId = useRef<string | undefined>(undefined);
  const [selectedTreeId, setSelectedTreeId] = useState("");
  const [growthStage, setGrowthStage] = useState("");
  const [countFruit, setCountFruit] = useState(false);
  const [validation, setValidation] = useState("");
  const attempt = useRef<{ content: string; syncId: string } | null>(null);
  const plots = useFarmerPlotsQuery({ page });
  const plotOptions = plots.data?.data ?? [];
  const orderOptions = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.ORDERS, "journal-create-options"],
    enabled: !orderId,
    queryFn: async ({ signal }) => {
      const items = [];
      for (let currentPage = 1; ; currentPage++) {
        const result = await getFarmerOrdersAPI(
          { page: currentPage, size: 100 },
          signal,
        );
        items.push(
          ...result.data.filter((item) =>
            [
              "CONFIRMED",
              "GROWING",
              "READY_TO_HARVEST",
              "HARVESTED",
              "FULFILLING",
              "SHIPPING",
              "COMPLETED",
            ].includes(String(item.status)),
          ),
        );
        if (!result.hasNext) return items;
      }
    },
  });
  const plotDetail = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.PLOTS, "detail", plotId],
    enabled: !!plotId && !plotOptions.some((plot) => plot.id === plotId),
    queryFn: () => getFarmerPlotAPI(plotId),
  });
  const options =
    plotDetail.data?.id === plotId &&
    !plotOptions.some((plot) => plot.id === plotId)
      ? [plotDetail.data, ...plotOptions]
      : plotOptions;
  const basePlot = options.find((plot) => plot.id === plotId);
  const fruitStage =
    growthStage === "FRUITING" || growthStage === "NEAR_HARVEST";
  const baseIsLot = basePlot?.kind === "LOT";
  const [observations, setObservations] = useState<
    { treeId: string; count: string }[]
  >([]);
  const [aiTreeId, setAiTreeId] = useState("");
  const [representative, setRepresentative] = useState(false);
  const journalOrder = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.ORDERS, "journal-scope", activeOrderId],
    enabled: Boolean(activeOrderId),
    queryFn: ({ signal }) => getFarmerOrderAPI(activeOrderId!, signal),
  });
  const grouped = journalOrder.data?.adoptionKind === "TREE_GROUP";
  const canSelectTree = grouped || journalOrder.data?.adoptionKind === "LOT";
  const spansLots = (journalOrder.data?.adoptionLotIds?.length ?? 0) > 1;
  const scopedIds = journalOrder.data?.adoptedTreeIds;
  useEffect(() => {
    if (!activeOrderId) {
      appliedOrderId.current = undefined;
      return;
    }
    if (
      !journalOrder.data ||
      journalOrder.data.id !== activeOrderId ||
      appliedOrderId.current === activeOrderId
    )
      return;
    appliedOrderId.current = activeOrderId;
    const orderPlotId = String(
      journalOrder.data.adoptionLotId ?? journalOrder.data.plotId ?? "",
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (orderPlotId) setPlotId(orderPlotId);
    setSelectedTreeId("");
  }, [activeOrderId, journalOrder.data]);
  const trees = useQuery({
    queryKey: [...QUERY_KEYS.FARMER.PLOTS, "journal-lot-trees", plotId],
    enabled: baseIsLot && (fruitStage || canSelectTree),
    queryFn: async ({ signal }) => {
      const items = [];
      for (let currentPage = 1; ; currentPage++) {
        const result = await getFarmerPlotsAPI(
          { parentPlotId: plotId, page: currentPage, size: 100 },
          signal,
        );
        items.push(
          ...result.data.filter((tree) =>
            [
              "AVAILABLE",
              "RESERVED",
              "ADOPTED",
              "GROWING",
              "HARVESTED",
            ].includes(tree.status),
          ),
        );
        if (!result.hasNext) return items;
      }
    },
  });
  const visibleTrees: {
    id: string;
    name?: string;
    cropType?: string;
    lotName?: string;
  }[] = (
    activeOrderId && (journalOrder.isPending || journalOrder.isError)
      ? []
      : grouped && journalOrder.data?.adoptedTrees
        ? [...journalOrder.data.adoptedTrees]
        : (trees.data ?? []).filter(
            (tree) => !scopedIds || scopedIds.includes(tree.id),
          )
  ).sort(compareTreeNames);
  const selectedTree = visibleTrees.find((tree) => tree.id === selectedTreeId);
  const selectedPlot =
    selectedTree && basePlot
      ? { ...basePlot, ...selectedTree, kind: "TREE" as const }
      : basePlot;
  const isLot = baseIsLot && !selectedTreeId;
  const aiTrees = visibleTrees.filter((tree) =>
    supportsFruitCount(tree.cropType),
  );
  const visibleTreeGroups = visibleTrees.reduce<
    Record<string, typeof visibleTrees>
  >((groups, tree) => {
    const lotName = tree.lotName ?? "Vườn của đơn";
    (groups[lotName] ??= []).push(tree);
    return groups;
  }, {});
  const countAvailable =
    fruitStage &&
    (isLot ? aiTrees.length > 0 : supportsFruitCount(selectedPlot?.cropType));
  const photoSuitable =
    !!photo && ["image/jpeg", "image/png", "image/webp"].includes(photo.type);
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const farmerId = portalSession("farmer")?.user.id;
    const key = farmerId
      ? JSON.stringify([farmerId, activeOrderId ?? null, initialPlotId ?? null])
      : undefined;
    draftKey.current = key;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraftLoaded(false);
    setRestored(false);
    const read = key ? readJournalDraft(key) : Promise.resolve(undefined);
    void read
      .then((saved) => {
        if (active) {
          setDraft(saved);
          setDraftLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setDraftError("Không đọc được bản nháp trên thiết bị này.");
          setDraftLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [initialPlotId, activeOrderId]);

  function currentDraft(data: FormData, savedAt: number): JournalDraft {
    return {
      plotId,
      selectedTreeId,
      selectedOrderId,
      growthStage,
      countFruit,
      observations,
      aiTreeId,
      representative,
      photo,
      uploadedUrl:
        photo && uploaded.current?.file === photo
          ? uploaded.current.url
          : undefined,
      attempt: attempt.current,
      activityType: String(data.get("activityType") ?? "WATERING"),
      occurredAt: String(data.get("occurredAt") ?? ""),
      description: String(data.get("description") ?? ""),
      media: String(data.get("media") ?? ""),
      savedAt,
    };
  }

  const persistDraft = async (data: FormData, savedAt: number) => {
    const key = draftKey.current;
    setSaving(true);
    setDraftError("");
    try {
      if (!key) throw new Error("Missing farmer session");
      const value = currentDraft(data, savedAt);
      await saveJournalDraft(key, value);
      setDraft(value);
      setRestored(true);
    } catch {
      setDraftError(
        "Chưa lưu được bản nháp trên thiết bị. Hãy giữ trang này mở và thử lưu lại.",
      );
    } finally {
      setSaving(false);
    }
  };

  function restoreDraft(saved: JournalDraft) {
    if (!form.current) return;
    const { elements } = form.current;
    for (const name of [
      "activityType",
      "occurredAt",
      "description",
      "media",
    ] as const) {
      const field = elements.namedItem(name) as
        | HTMLInputElement
        | HTMLSelectElement
        | HTMLTextAreaElement
        | null;
      if (field) {
        field.value = saved[name];
        const details = field.closest("details");
        if (details && saved[name]) details.open = true;
      }
    }
    setPlotId(saved.plotId);
    setSelectedTreeId(saved.selectedTreeId ?? "");
    setSelectedOrderId(saved.selectedOrderId ?? orderId ?? "");
    setGrowthStage(saved.growthStage);
    setObservations(saved.observations);
    setAiTreeId(saved.aiTreeId);
    setRepresentative(saved.representative);
    choosePhoto(saved.photo);
    setCountFruit(saved.countFruit);
    attempt.current = saved.attempt;
    uploaded.current =
      saved.photo && saved.uploadedUrl
        ? { file: saved.photo, url: saved.uploadedUrl }
        : null;
    setRestored(true);
  }

  function choosePhoto(file: File | null) {
    attempt.current = null;
    setPhoto(file);
    setCountFruit(false);
    setPhotoPreview(
      file?.type.startsWith("image/") ? URL.createObjectURL(file) : "",
    );
  }

  const journal = useMutation({
    networkMode: "always",
    mutationFn: async ({
      analyze,
      ...entry
    }: Parameters<typeof createFarmerJournalAPI>[0] & { analyze: boolean }) => {
      if (!photo) return createFarmerJournalAPI(entry);
      if (uploaded.current?.file !== photo)
        uploaded.current = {
          file: photo,
          url: await uploadJournalMedia(photo),
        };
      return createFarmerJournalAPI({
        ...entry,
        mediaUrls: [uploaded.current.url, ...entry.mediaUrls],
        ...(analyze ? { fruitCountImageUrl: uploaded.current.url } : {}),
      });
    },
    onSuccess: async () => {
      const key = draftKey.current;
      if (key) {
        await removeJournalDraft(key).catch(() => {
          setDraftError(
            "Đã gửi nhật ký nhưng chưa xóa được bản nháp trên thiết bị.",
          );
        });
      }
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.FARMER.JOURNAL,
      });
    },
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !activeOrderId ||
      !selectedPlot ||
      !plotId ||
      submitting.current ||
      journal.isSuccess ||
      camera
    )
      return;

    const data = new FormData(event.currentTarget);
    const description = String(data.get("description") ?? "").trim();
    const date = new Date(String(data.get("occurredAt") ?? ""));
    const media = String(data.get("media") ?? "").trim();
    if (
      !description ||
      Number.isNaN(date.getTime()) ||
      (media && !/^https?:\/\//i.test(media))
    ) {
      setValidation(
        "Nhập nội dung, thời gian hợp lệ và dùng liên kết ảnh HTTP hoặc HTTPS.",
      );
      return;
    }

    if (photo && (photo.size === 0 || photo.size > 5 * 1024 * 1024)) {
      setValidation("Chọn tệp có dung lượng từ 1 byte đến 5 MB.");
      return;
    }
    const analyze = countAvailable && photoSuitable && countFruit;
    const manual =
      isLot && fruitStage
        ? observations.map(({ treeId, count }) => ({
            treeId,
            count: Number(count),
          }))
        : [];
    const missingObservedTree =
      isLot && fruitStage && observations.some(({ treeId }) => !treeId);
    if (missingObservedTree) {
      setValidation("Hãy chọn cây cho từng dòng quan sát được tô đỏ.");
      return;
    }
    if (
      isLot &&
      fruitStage &&
      (observations.some(
        ({ treeId, count }) =>
          !treeId ||
          count === "" ||
          !Number.isInteger(Number(count)) ||
          Number(count) < 0 ||
          Number(count) > 100_000,
      ) ||
        new Set(manual.map(({ treeId }) => treeId)).size !== manual.length ||
        (analyze &&
          (!aiTreeId || manual.some(({ treeId }) => treeId === aiTreeId))))
    ) {
      setValidation(
        "Chọn đúng cây và nhập một số đếm cho mỗi cây trong lần kiểm tra.",
      );
      return;
    }
    setValidation("");
    const entry = {
      plotId: selectedTreeId || plotId,
      orderId: activeOrderId,
      ...(grouped && !selectedTreeId ? { orderTreeGroup: true } : {}),
      growthStage: growthStage || undefined,
      analyze,
      ...(isLot && fruitStage
        ? {
            fruitObservations: manual,
            representativeSample: representative && !spansLots,
            ...(analyze ? { fruitSampleTreeId: aiTreeId } : {}),
          }
        : {}),
      activityType: String(data.get("activityType")),
      description,
      occurredAt: date.toISOString(),
      mediaUrls: media ? [media] : [],
    };
    const content = JSON.stringify(entry);
    if (attempt.current?.content !== content) {
      attempt.current = { content, syncId: crypto.randomUUID() };
    }
    const entryToSend = { ...entry, syncId: attempt.current.syncId };
    submitting.current = true;
    try {
      await persistDraft(data, journalDraftTimestamp());
      if (navigator.onLine) await journal.mutateAsync(entryToSend);
    } catch {
      // The mutation displays the send error and the saved draft can be retried.
    } finally {
      submitting.current = false;
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <Link
        href={orderId ? `/orders/${encodeURIComponent(orderId)}` : "/journal"}
        className="inline-flex items-center gap-2 text-sm font-bold text-[#347858]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />{" "}
        {orderId ? "Quay lại đơn nhận nuôi" : "Quay lại nhật ký"}
      </Link>
      <h1 className="my-5 text-3xl font-black tracking-tight">
        Ghi hoạt động chăm sóc
      </h1>
      {journal.isSuccess ? (
        <div className="rounded-xl border border-[#183f31]/15 bg-white p-6">
          <p role="status" className="mb-4 font-bold text-[#347858]">
            Đã gửi nhật ký.
          </p>
          {draftError && (
            <p role="status" className="mb-3 text-sm text-amber-800">
              {draftError}
            </p>
          )}
          {journal.data.aiAnalysisStatus === "PENDING" && (
            <p className="mb-3 text-sm">Ảnh đang chờ đếm quả.</p>
          )}
          {journal.data.id && (
            <Link
              href={`/journal/${journal.data.id}`}
              className="mr-4 underline"
            >
              Xem nhật ký vừa gửi
            </Link>
          )}
          <Link href="/journal" className="underline">
            Xem danh sách nhật ký
          </Link>
        </div>
      ) : (
        <form
          ref={form}
          onSubmit={submit}
          className="rounded-xl border border-[#183f31]/15 bg-white p-6"
        >
          <fieldset
            disabled={journal.isPending || saving || !draftLoaded}
            className="space-y-5"
          >
            {!online && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-900"
              >
                <WifiOff
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                Đang mất kết nối. Bạn vẫn có thể lưu bản nháp kèm ảnh, rồi mở
                lại và gửi khi có mạng.
              </p>
            )}
            {draft && !restored && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#edf4e9] p-3 text-sm">
                <span>Có bản nháp từ lần ghi trước trên thiết bị này.</span>
                <button
                  type="button"
                  className="font-bold underline"
                  onClick={() => restoreDraft(draft)}
                >
                  Mở bản nháp
                </button>
              </div>
            )}
            {!orderId && (
              <label className="block text-sm font-bold">
                <span>
                  Đơn nhận nuôi
                  <RequiredMark />
                </span>
                <select
                  className={inputClass + " pe-10"}
                  value={selectedOrderId}
                  onChange={(event) => {
                    setSelectedOrderId(event.target.value);
                    setPlotId("");
                    setSelectedTreeId("");
                    setCountFruit(false);
                    setObservations([]);
                    setAiTreeId("");
                    setRepresentative(false);
                  }}
                  required
                >
                  <option value="">Chọn đơn nhận nuôi</option>
                  {(orderOptions.data ?? []).map((item) => (
                    <option key={String(item.id)} value={String(item.id)}>
                      {[
                        item.orderCode ??
                          item.code ??
                          `#${String(item.id).slice(0, 8)}`,
                        item.customerName,
                        item.plotName,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </option>
                  ))}
                </select>
                {orderOptions.isError && (
                  <p
                    role="alert"
                    className="mt-1 text-xs font-normal text-red-700"
                  >
                    Không tải được đơn nhận nuôi. Chọn lại để thử.
                  </p>
                )}
              </label>
            )}
            {activeOrderId ? (
              <fieldset
                disabled={journalOrder.isPending}
                className="space-y-5 disabled:opacity-70"
              >
                <div className="space-y-3 rounded-lg border border-[#c6d7c7] bg-[#f6f9f3] p-4 text-sm">
                  <p className="font-bold">Đơn → Vườn/lô → Cây</p>
                  {journalOrder.isPending ? (
                    <p role="status">Đang tải đơn và vườn liên quan…</p>
                  ) : journalOrder.isError ? (
                    <p role="alert" className="text-red-700">
                      Không tải được thông tin đơn.{" "}
                      <button
                        type="button"
                        className="underline"
                        onClick={() => void journalOrder.refetch()}
                      >
                        Thử lại
                      </button>
                    </p>
                  ) : (
                    <>
                      <p>
                        <span className="font-semibold">Đơn:</span>{" "}
                        {String(
                          journalOrder.data?.orderCode ??
                            journalOrder.data?.code ??
                            `#${activeOrderId.slice(0, 8)}`,
                        )}
                      </p>
                      <p>
                        <span className="font-semibold">Vườn/lô:</span>{" "}
                        {String(
                          basePlot?.name ??
                            journalOrder.data?.plotName ??
                            basePlot?.cropType ??
                            "Đang xác định theo đơn",
                        )}
                      </p>
                      {canSelectTree && (
                        <label className="block font-bold">
                          {grouped ? "Phạm vi nhật ký" : "Cây cụ thể"}{" "}
                          <span className="font-normal">
                            (
                            {grouped
                              ? "chọn cả nhóm cây của đơn hoặc một cây"
                              : "chọn cả lô hoặc một cây trong đơn"}
                            )
                          </span>
                          <select
                            className={inputClass + " pe-10"}
                            value={selectedTreeId}
                            onChange={(event) => {
                              setSelectedTreeId(event.target.value);
                              setCountFruit(false);
                              setObservations([]);
                              setAiTreeId("");
                              setRepresentative(false);
                            }}
                          >
                            <option value="">
                              {grouped
                                ? "Cả đơn (nhóm cây đã nhận nuôi)"
                                : "Cả lô"}
                            </option>
                            {Object.entries(visibleTreeGroups).map(
                              ([lotName, groupTrees]) => (
                                <optgroup key={lotName} label={lotName}>
                                  {groupTrees.map((tree) => (
                                    <option key={tree.id} value={tree.id}>
                                      {tree.name ?? tree.cropType ?? tree.id}
                                    </option>
                                  ))}
                                </optgroup>
                              ),
                            )}
                          </select>
                          {trees.isPending && (
                            <span className="mt-1 block font-normal">
                              Đang tải danh sách cây trong vườn…
                            </span>
                          )}
                          {trees.isError && (
                            <span className="mt-1 block font-normal text-red-700">
                              Không tải được cây. Hãy thử lại.
                            </span>
                          )}
                        </label>
                      )}
                    </>
                  )}
                </div>
                {plots.isPending && (
                  <LoadingContent label="Đang tải lô trồng…" />
                )}
                {plots.isError && (
                  <p role="alert" className="text-sm text-red-700">
                    Không tải được lô trồng.{" "}
                    <button
                      type="button"
                      onClick={() => plots.refetch()}
                      className="underline"
                    >
                      Thử lại
                    </button>
                  </p>
                )}
                {plots.isSuccess && !plots.data.totalItems && (
                  <p role="status" className="text-sm">
                    Nhà vườn chưa có lô trồng.
                  </p>
                )}
                <label className="block text-sm font-bold">
                  <span>
                    Công việc
                    <RequiredMark />
                  </span>
                  <select
                    name="activityType"
                    className={inputClass + " pe-10"}
                    required
                  >
                    <option value="WATERING">Tưới nước</option>
                    <option value="PLANTING">Gieo trồng</option>
                    <option value="FERTILIZING">Bón phân</option>
                    <option value="PEST_CHECK">Kiểm tra sâu bệnh</option>
                    <option value="OTHER">Công việc khác</option>
                  </select>
                </label>
                <label className="block text-sm font-bold">
                  <span>
                    Thời gian thực hiện
                    <RequiredMark />
                  </span>
                  <input
                    name="occurredAt"
                    type="datetime-local"
                    className={inputClass}
                    required
                  />
                </label>
                <label className="block text-sm font-bold">
                  <span>
                    Nội dung nhật ký
                    <RequiredMark />
                  </span>
                  <textarea
                    name="description"
                    className={inputClass}
                    rows={4}
                    maxLength={2000}
                    required
                  />
                </label>
                <div className="space-y-3">
                  <p className="text-sm font-bold">Tệp đính kèm</p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setValidation("");
                        setCamera(true);
                      }}
                      disabled={!!camera}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#183f31]/20 px-3 py-2 text-sm font-bold"
                    >
                      <Camera aria-hidden="true" className="size-4" /> Chụp ảnh
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#183f31]/20 px-3 py-2 text-sm font-bold focus-within:ring-2">
                      <Upload aria-hidden="true" className="size-4" /> Chọn tệp
                      <input
                        className="sr-only"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        type="file"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            choosePhoto(file);
                            setCamera(false);
                          }
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {camera && (
                    <PhotoCamera
                      onClose={() => setCamera(false)}
                      onCapture={(file) => {
                        choosePhoto(file);
                        setCamera(false);
                      }}
                    />
                  )}
                  {photo && (
                    <div>
                      {/* eslint-disable-next-line @next/next/no-img-element -- Local file preview. */}
                      {photoPreview && (
                        <img
                          src={photoPreview}
                          alt="Ảnh xem trước"
                          onError={() => setPhotoPreview("")}
                          className="mb-2 max-h-52 rounded-lg object-contain"
                        />
                      )}
                      <p className="text-sm">
                        {photo.name}{" "}
                        <button
                          type="button"
                          onClick={() => choosePhoto(null)}
                          className="ml-2 underline"
                        >
                          Bỏ tệp
                        </button>
                      </p>
                    </div>
                  )}
                </div>
                <details>
                  <summary className="cursor-pointer text-sm font-semibold">
                    Thêm liên kết ảnh
                  </summary>
                  <label className="block text-sm">
                    <span className="sr-only">
                      Liên kết ảnh (không bắt buộc)
                    </span>
                    <input
                      name="media"
                      inputMode="url"
                      className={inputClass}
                      placeholder="https://…"
                    />
                  </label>
                </details>
                <label className="block text-sm font-bold">
                  Giai đoạn cây (không bắt buộc)
                  <select
                    className={inputClass + " pe-10"}
                    value={growthStage}
                    onChange={(event) => {
                      setGrowthStage(event.target.value);
                      setCountFruit(false);
                    }}
                  >
                    <option value="">Chọn giai đoạn</option>
                    {Object.entries(growthStages).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {isLot && fruitStage && (
                  <div className="space-y-3 rounded-lg border border-[#c6d7c7] bg-[#f6f9f3] p-4 text-sm">
                    <h2 className="font-bold">
                      Số trái quan sát{" "}
                      {grouped ? "trong nhóm cây của đơn" : "trong lô"}
                    </h2>
                    {journalOrder.isError && (
                      <p role="alert">
                        Chưa tải được phạm vi cây của đơn.{" "}
                        <button
                          type="button"
                          className="underline"
                          onClick={() => void journalOrder.refetch()}
                        >
                          Thử lại
                        </button>
                      </p>
                    )}
                    <p>
                      Nhập một số đếm cho mỗi cây được kiểm tra. Nhiều ảnh của
                      cùng một cây có thể chứa các trái trùng nhau.
                    </p>
                    {trees.isPending && (
                      <p role="status">Đang tải cây trong lô…</p>
                    )}
                    {trees.isError && (
                      <p role="alert">
                        Không tải được cây trong lô.{" "}
                        <button
                          type="button"
                          className="underline"
                          onClick={() => void trees.refetch()}
                        >
                          Thử lại
                        </button>
                      </p>
                    )}
                    {observations.map((observation, index) => (
                      <div
                        key={index}
                        className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]"
                      >
                        <div>
                          <select
                            aria-label={`Cây quan sát ${index + 1}`}
                            aria-invalid={!observation.treeId}
                            value={observation.treeId}
                            onChange={(event) => {
                              setObservations(
                                observations.map((row, i) =>
                                  i === index
                                    ? { ...row, treeId: event.target.value }
                                    : row,
                                ),
                              );
                              setValidation("");
                            }}
                            className={
                              inputClass +
                              (!observation.treeId
                                ? " border-red-600 ring-1 ring-red-600"
                                : "")
                            }
                          >
                            <option value="">Chọn cây</option>
                            {visibleTrees.map((tree) => (
                              <option key={tree.id} value={tree.id}>
                                {[tree.lotName, tree.name ?? tree.cropType]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </option>
                            ))}
                          </select>
                          {!observation.treeId && (
                            <p className="mt-1 text-xs font-semibold text-red-700">
                              Chọn cây cho dòng này.
                            </p>
                          )}
                        </div>
                        <div>
                          <input
                            aria-label={`Số trái cây ${index + 1}`}
                            aria-invalid={!/^\d+$/.test(observation.count)}
                            type="number"
                            min={0}
                            max={100000}
                            value={observation.count}
                            onChange={(event) => {
                              setObservations(
                                observations.map((row, i) =>
                                  i === index
                                    ? { ...row, count: event.target.value }
                                    : row,
                                ),
                              );
                              setValidation("");
                            }}
                            className={
                              inputClass +
                              (!/^\d+$/.test(observation.count)
                                ? " border-red-600 ring-1 ring-red-600"
                                : "")
                            }
                          />
                          {!/^\d+$/.test(observation.count) && (
                            <p className="mt-1 text-xs font-semibold text-red-700">
                              Nhập số trái cho cây này.
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          className="underline"
                          onClick={() =>
                            setObservations(
                              observations.filter((_, i) => i !== index),
                            )
                          }
                        >
                          Bỏ
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="font-semibold underline disabled:opacity-50"
                      disabled={observations.length >= visibleTrees.length}
                      onClick={() =>
                        setObservations([
                          ...observations,
                          { treeId: "", count: "" },
                        ])
                      }
                    >
                      Thêm cây đã đếm
                    </button>
                    {spansLots ? (
                      <p>
                        Đơn có nhiều lô nên chỉ hiển thị số trái quan sát được.
                      </p>
                    ) : (
                      <label className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={representative}
                          onChange={(event) =>
                            setRepresentative(event.target.checked)
                          }
                        />
                        Mẫu đại diện cho {grouped ? "nhóm cây của đơn" : "lô"}.
                        Cho phép ước tính từ ít nhất 3 cây đã xác nhận.
                      </label>
                    )}
                  </div>
                )}
                {countAvailable && (
                  <div className="rounded-lg bg-[#edf4e9] p-4 text-sm">
                    <label className="flex items-center gap-2 font-semibold">
                      <input
                        type="checkbox"
                        checked={countFruit && photoSuitable}
                        disabled={!photoSuitable}
                        onChange={(event) =>
                          setCountFruit(event.target.checked)
                        }
                      />
                      Đếm quả bằng AI từ ảnh đính kèm
                    </label>
                    {isLot && countFruit && (
                      <label className="mt-2 block font-semibold">
                        Cây trong ảnh AI
                        <select
                          aria-invalid={!aiTreeId}
                          className={
                            inputClass +
                            (!aiTreeId
                              ? " border-red-600 ring-1 ring-red-600"
                              : "")
                          }
                          value={aiTreeId}
                          onChange={(event) => {
                            setAiTreeId(event.target.value);
                            setValidation("");
                          }}
                        >
                          <option value="">Chọn cây đã chụp</option>
                          {aiTrees.map((tree) => (
                            <option key={tree.id} value={tree.id}>
                              {[tree.lotName, tree.name ?? tree.cropType]
                                .filter(Boolean)
                                .join(" · ")}
                            </option>
                          ))}
                        </select>
                        {!aiTreeId && (
                          <span className="mt-1 block text-xs font-semibold text-red-700">
                            Chọn cây có trong ảnh để gắn kết quả đếm.
                          </span>
                        )}
                      </label>
                    )}
                    <p className="mt-1">
                      Chụp hoặc chọn một ảnh JPG, PNG hoặc WebP rõ quả. Bạn có
                      thể duyệt số đếm sau khi gửi nhật ký.
                    </p>
                  </div>
                )}
                {validation && (
                  <p
                    role="alert"
                    className="text-sm font-semibold text-red-700"
                  >
                    {validation}
                  </p>
                )}
                {draftError && (
                  <p role="alert" className="text-sm text-red-700">
                    {draftError}
                  </p>
                )}
                {journal.isError && (
                  <p role="alert" className="text-sm text-red-700">
                    Gửi lỗi.{" "}
                    {journal.error instanceof Error
                      ? journal.error.message
                      : "Kiểm tra kết nối và thử gửi lại."}
                  </p>
                )}
                {draft && restored && (
                  <p role="status" className="text-sm text-[#347858]">
                    Đã lưu nháp lúc{" "}
                    {new Date(draft.savedAt).toLocaleTimeString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    trên thiết bị này.
                  </p>
                )}
                <button
                  type="button"
                  disabled={camera}
                  onClick={() => {
                    if (form.current)
                      void persistDraft(
                        new FormData(form.current),
                        journalDraftTimestamp(),
                      );
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#183f31]/20 px-5 py-3 text-sm font-bold"
                >
                  <Save aria-hidden="true" className="size-4" />{" "}
                  {saving ? "Đang lưu…" : "Lưu nháp trên thiết bị"}
                </button>
                <button
                  type="submit"
                  disabled={
                    !online ||
                    !activeOrderId ||
                    !selectedPlot ||
                    journal.isPending ||
                    camera
                  }
                  className="w-full rounded-lg bg-[#153f30] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {journal.isPending
                    ? "Đang gửi…"
                    : journal.isError
                      ? "Thử gửi lại"
                      : "Gửi nhật ký"}
                </button>
              </fieldset>
            ) : (
              <p role="status" className="rounded-lg bg-[#f6f9f3] p-4 text-sm">
                Chọn đơn nhận nuôi trước. Sau đó chọn ghi nhật ký cho cả lô, một
                cây, hoặc cả nhóm cây trong đơn.
              </p>
            )}
          </fieldset>
        </form>
      )}
    </section>
  );
}
