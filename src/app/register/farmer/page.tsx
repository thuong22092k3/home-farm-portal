"use client";

import Link from "next/link";
import { ArrowUpRight, Building2, Check, ChevronRight, FileText, Landmark, Sprout, UserRound } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { apiClient, type ApiErrorResponse } from "@/data/api/apiClient";

const policyVersion = "demo-v1";
const policies = [
  ["dieu-khoan-doi-tac", "Điều khoản tham gia dành cho đối tác"],
  ["chinh-sach-doi-soat", "Chính sách phí và đối soát"],
  ["chinh-sach-du-lieu", "Chính sách dữ liệu hồ sơ đăng ký"],
];

const steps = ["Hồ sơ đối tác", "Liên hệ và ngân hàng", "Điều khoản và chính sách"];

async function prepareLicensePhoto(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw new Error("Chọn ảnh JPEG, PNG hoặc WebP tối đa 10 MB.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Không đọc được ảnh giấy phép. Hãy thử ảnh khác.");
  });
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Không xử lý được ảnh trên trình duyệt này.");
    for (const limit of [1440, 1200, 960]) {
      const ratio = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.8, 0.65, 0.5]) {
        const photo = canvas.toDataURL("image/jpeg", quality);
        const prefix = "data:image/jpeg;base64,";
        if (!photo.startsWith(prefix)) continue;
        const padding = photo.endsWith("==") ? 2 : photo.endsWith("=") ? 1 : 0;
        if ((photo.length - prefix.length) * 3 / 4 - padding <= 64 * 1024) return photo;
      }
    }
    throw new Error("Không thể nén ảnh giấy phép. Hãy cắt gọn phần giấy phép rồi chọn lại.");
  } finally {
    bitmap.close();
  }
}

const inputClass = "min-h-11 w-full rounded-md border border-[#c9d5ca] bg-white px-3 py-2 font-normal focus:outline-2 focus:outline-[#347858]";

function RequiredMark() {
  return <span className="text-red-700" aria-hidden="true"> *</span>;
}

function Field({ label, required, ...props }: ComponentProps<"input"> & { label: string }) {
  return <label className="grid content-start gap-1.5 text-sm font-semibold">
    <span>{label}{required && <RequiredMark />}</span>
    <input className={inputClass} required={required} {...props} />
  </label>;
}

function FormGroup({ title, icon: Icon, active, children }: {
  title: string;
  icon: typeof Sprout;
  active: boolean;
  children: ReactNode;
}) {
  return <fieldset hidden={!active} disabled={!active} className="min-w-0 rounded-md border border-[#d8e1d3] bg-white px-4 pb-5 sm:px-6">
    <legend className="px-2 text-base font-bold">
      <span className="inline-flex items-center gap-2"><Icon aria-hidden="true" className="size-5 text-[#347858]" />{title}</span>
    </legend>
    <div className="mt-3 grid gap-4 sm:grid-cols-2">{children}</div>
  </fieldset>;
}

export default function FarmerRegistration() {
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState("");
  const [processing, setProcessing] = useState(false);
  const savedFields = useRef<Record<string, unknown>>({});
  const finalStep = step === steps.length - 1;
  const registration = useMutation({
    mutationFn: (data: Record<string, unknown>) => apiClient.post("auth/farmer/register", data),
  });
  const error = registration.error as ApiErrorResponse | null;

  async function continueRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing || registration.isPending) return;
    setStepError("");
    registration.reset();
    const form = event.currentTarget;
    const blank = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'input[required]:not([type="checkbox"]), textarea[required]',
    )).find((field) => !field.matches(":disabled") && !field.value.trim());
    if (blank) {
      setStepError("Điền đầy đủ các trường có dấu * trước khi tiếp tục.");
      blank.focus();
      return;
    }
    const values = Object.fromEntries(new FormData(form));
    const textFields = Object.fromEntries(Object.entries(values).filter(([, value]) => typeof value === "string"));
    if (step === 1) {
      const bank = ["bankName", "bankAccountHolder", "bankAccountLast4"].map((key) => String(values[key] ?? "").trim());
      if (bank.some(Boolean) && !bank.every(Boolean)) {
        setStepError("Điền đủ tên ngân hàng, chủ tài khoản và 4 số cuối hoặc để trống cả ba.");
        return;
      }
    }
    if (step === 0) {
      const file = values.licenseFile;
      let licensePhoto: string | undefined;
      if (file instanceof File && file.size > 0) {
        setProcessing(true);
        try {
          licensePhoto = await prepareLicensePhoto(file);
        } catch (cause) {
          setStepError(cause instanceof Error ? cause.message : "Không xử lý được ảnh giấy phép.");
          return;
        } finally {
          setProcessing(false);
        }
      }
      savedFields.current.licensePhoto = licensePhoto;
    }
    Object.assign(savedFields.current, textFields);
    if (finalStep) {
      registration.mutate({ ...savedFields.current, policyVersion, acceptedPolicies: values.acceptedPolicies === "on" });
    } else {
      setStep(step + 1);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-5 py-10 text-[#153f30]">
      <Link href="/login/farmer" className="text-sm font-semibold underline">← Đăng nhập nhà vườn</Link>
      <h1 className="text-3xl font-black">Đăng ký nhà vườn hoặc HTX</h1>
      {registration.isSuccess ? (
        <p role="status" className="rounded-md bg-[#e7efdc] p-4">Đã gửi hồ sơ. Bạn có thể đăng nhập sau khi quản trị viên duyệt tài khoản.</p>
      ) : (
        <form className="grid gap-6" onSubmit={continueRegistration}>
          <ol aria-label="Tiến độ đăng ký" className="grid gap-2 sm:grid-cols-3 sm:gap-4">
            {steps.map((name, index) => {
              const done = index < step;
              const current = index === step;
              const color = current ? "border-[#347858] bg-[#e7efdc]" :
                done ? "border-[#d8e1d3] bg-white text-[#245b43]" : "border-[#d8e1d3] bg-white text-[#62756b]";
              return (
                <li key={name} aria-current={current ? "step" : undefined} className="relative">
                  <div className={`flex h-full items-center gap-3 rounded-md border px-3 py-2.5 ${color}`}>
                    <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${done || current ? "bg-[#153f30] text-white" : "bg-[#edf1ea]"}`}>
                      {done ? <Check className="size-4" /> : index + 1}
                    </span>
                    <span className="min-w-0 text-sm"><span className="block font-semibold">{name}</span>
                      <span className="block text-xs">{done ? "Đã hoàn thành" : current ? "Đang thực hiện" : "Chưa thực hiện"}</span>
                    </span>
                  </div>
                  {index < steps.length - 1 && <ChevronRight aria-hidden="true" className="absolute -right-4 top-1/2 hidden size-4 -translate-y-1/2 text-[#527360] sm:block" />}
                </li>
              );
            })}
          </ol>
          <p className="text-sm text-[#52665c]"><RequiredMark /> Trường bắt buộc</p>
          <FormGroup active={step === 0} title="Thông tin cơ bản" icon={Sprout}>
            <label className="grid gap-1.5 text-sm font-semibold"><span>Loại đối tác<RequiredMark /></span>
              <select name="partnerType" required className={inputClass}>
                <option value="FARM">Nhà vườn</option><option value="COOPERATIVE">Hợp tác xã</option>
              </select>
            </label>
            <Field name="farmName" label="Tên nhà vườn hoặc HTX" required maxLength={180} />
            <Field name="region" label="Tỉnh / thành phố" required maxLength={180} />
            <Field name="address" label="Địa chỉ vườn hoặc trụ sở" required maxLength={240} />
          </FormGroup>
          <FormGroup active={step === 0} title="Thông tin kinh doanh" icon={Building2}>
            <Field name="legalName" label="Tên pháp lý (nếu có)" maxLength={180} />
            <Field name="registrationNumber" label="Mã số thuế hoặc mã đăng ký (nếu có)" maxLength={50} />
            <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2"><span>Cây trồng hoặc sản phẩm cung ứng<RequiredMark /></span>
              <textarea name="businessDescription" rows={3} required maxLength={500} className={inputClass} />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2">Ảnh giấy phép kinh doanh (nếu có)
              <input name="licenseFile" type="file" accept="image/jpeg,image/png,image/webp"
                aria-describedby="license-tip" className={inputClass} />
              <span id="license-tip" className="font-normal text-[#52665c]">JPEG, PNG hoặc WebP. Chọn ảnh rõ chữ, tối đa 10 MB.</span>
            </label>
          </FormGroup>
          <FormGroup active={step === 1} title="Thông tin người phụ trách" icon={UserRound}>
            <Field name="name" label="Họ và tên" autoComplete="name" required maxLength={180} />
            <Field name="contactRole" label="Chức vụ hoặc vai trò (nếu có)" maxLength={100} />
            <Field name="phone" label="Số điện thoại" type="tel" autoComplete="tel" required maxLength={30} />
            <Field name="email" label="Email đăng nhập" type="email" autoComplete="email" required />
            <Field name="password" label="Mật khẩu" type="password" autoComplete="new-password" required minLength={6} maxLength={1024} />
          </FormGroup>
          <FormGroup active={step === 1} title="Thông tin ngân hàng (tùy chọn)" icon={Landmark}>
            <p className="text-sm text-[#52665c] sm:col-span-2">Bản demo lưu tên ngân hàng, tên chủ tài khoản và 4 số cuối để tham chiếu hồ sơ.</p>
            <Field name="bankName" label="Tên ngân hàng" maxLength={120} />
            <Field name="bankAccountHolder" label="Tên chủ tài khoản" maxLength={180} />
            <Field name="bankAccountLast4" label="4 số cuối tài khoản" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} />
          </FormGroup>
          <FormGroup active={step === 2} title="Điều khoản và chính sách" icon={FileText}>
            <p className="rounded-md bg-[#e7efdc] p-3 text-sm sm:col-span-2">Với đơn hoàn tất, Home Farm thu phí nền tảng 18% và ghi 82% vào ví nhà vườn.</p>
            <ul className="divide-y rounded-md border border-[#d8e1d3] sm:col-span-2">
              {policies.map(([file, title]) => <li key={file}>
                <a href={`/policies/${file}-${policyVersion}.pdf`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-3 py-3 text-sm font-semibold hover:bg-[#f3f6ef]">
                  <span>{title}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#347858]">Xem PDF <ArrowUpRight aria-hidden="true" className="size-4" /></span>
                </a>
              </li>)}
            </ul>
            <label className="flex items-start gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="acceptedPolicies" required className="mt-0.5 size-4 shrink-0 accent-[#347858]" />
              <span>Tôi đã đọc và đồng ý với các tài liệu trên (phiên bản demo-v1).<RequiredMark /></span>
            </label>
          </FormGroup>
          {registration.isError && <p role="alert" className="text-sm text-red-700">
            {error?.message === "Email already exists" ? "Email đã được dùng để đăng ký nhà vườn." :
              error?.message ?? "Không gửi được hồ sơ. Vui lòng thử lại."}
          </p>}
          {stepError && <p role="alert" className="text-sm text-red-700">{stepError}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            {step > 0 && <button type="button" disabled={processing || registration.isPending}
              className="rounded-md border border-[#c9d5ca] bg-white px-4 py-2.5 font-semibold"
              onClick={() => { setStepError(""); registration.reset(); setStep(step - 1); }}>Quay lại</button>}
            <button type="submit" disabled={processing || registration.isPending}
              className="rounded-md bg-[#153f30] px-4 py-2.5 font-bold text-white disabled:opacity-60">
              {processing ? "Đang xử lý ảnh…" : registration.isPending ? "Đang gửi…" : finalStep ? "Gửi hồ sơ xét duyệt" : "Tiếp tục"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
