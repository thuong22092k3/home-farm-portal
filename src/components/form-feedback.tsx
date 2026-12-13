"use client";

import { useEffect } from "react";

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function isControl(value: unknown): value is Control {
  return value instanceof HTMLInputElement || value instanceof HTMLSelectElement || value instanceof HTMLTextAreaElement;
}

function isBlankText(field: Control) {
  return field.required && field.willValidate &&
    (field instanceof HTMLTextAreaElement ||
      field instanceof HTMLInputElement && ["text", "search", "tel", "email"].includes(field.type)) &&
    !field.value.trim();
}

function messageFor(field: Control) {
  if (field.validity.valueMissing || isBlankText(field)) {
    if (field instanceof HTMLSelectElement) return "Vui lòng chọn một giá trị.";
    if (field instanceof HTMLInputElement && field.type === "checkbox") return "Vui lòng xác nhận mục này.";
    return "Vui lòng điền thông tin bắt buộc.";
  }
  if (field.validity.typeMismatch && field instanceof HTMLInputElement && field.type === "email")
    return "Vui lòng nhập địa chỉ email hợp lệ.";
  if (field.validity.tooShort && !(field instanceof HTMLSelectElement)) return `Vui lòng nhập ít nhất ${field.minLength} ký tự.`;
  return "Vui lòng kiểm tra định dạng hoặc giới hạn của giá trị này.";
}

export function RequiredMark() {
  return <span className="required-mark" aria-hidden="true"> *</span>;
}

export function FormFeedback() {
  useEffect(() => {
    let sequence = 0;
    const errors = new WeakMap<Control, HTMLElement>();

    function show(field: Control) {
      let message = errors.get(field);
      if (!message || !message.isConnected) {
        message = document.createElement("span");
        message.id = `required-field-error-${++sequence}`;
        message.className = "form-field-error";
        message.setAttribute("role", "alert");
        field.insertAdjacentElement("afterend", message);
        errors.set(field, message);
        const describedBy = field.getAttribute("aria-describedby");
        field.setAttribute("aria-describedby", [describedBy, message.id].filter(Boolean).join(" "));
      }
      field.dataset.formInvalid = "true";
      message.textContent = messageFor(field);
    }

    function clear(field: Control) {
      const message = errors.get(field);
      if (!message) return;
      message.remove();
      errors.delete(field);
      delete field.dataset.formInvalid;
      const describedBy = field.getAttribute("aria-describedby")?.split(/\s+/).filter((id) => id && id !== message.id);
      if (describedBy?.length) field.setAttribute("aria-describedby", describedBy.join(" "));
      else field.removeAttribute("aria-describedby");
    }

    function onInvalid(event: Event) {
      if (isControl(event.target) && event.target.form) show(event.target);
    }

    function onEdit(event: Event) {
      const field = event.target;
      if (!isControl(field) || !errors.has(field)) return;
      if (field.validity.valid && !isBlankText(field)) clear(field);
      else show(field);
    }

    function onSubmit(event: Event) {
      if (!(event.target instanceof HTMLFormElement) || event.target.noValidate ||
          (event as SubmitEvent).submitter?.hasAttribute("formnovalidate")) return;
      const blanks = Array.from(event.target.elements).filter(isControl).filter(isBlankText);
      if (!blanks.length) return;
      event.preventDefault();
      event.stopPropagation();
      blanks.forEach(show);
      blanks[0].focus();
    }

    function onReset(event: Event) {
      if (event.target instanceof HTMLFormElement) Array.from(event.target.elements).filter(isControl).forEach(clear);
    }

    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("input", onEdit);
    document.addEventListener("change", onEdit);
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("reset", onReset);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", onEdit);
      document.removeEventListener("change", onEdit);
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("reset", onReset);
    };
  }, []);

  return null;
}
