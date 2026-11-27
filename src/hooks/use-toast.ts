"use client";

import type { ReactNode } from "react";
import { Toast } from "@base-ui/react/toast";

type ToastOptions = {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  variant?: "default" | "destructive";
  duration?: number;
};
export const toastManager = Toast.createToastManager<{ action?: ReactNode }>();

function options({ action, variant, duration, ...rest }: ToastOptions) {
  return { ...rest, type: variant, timeout: duration, data: { action } };
}

export function toast(input: ToastOptions) {
  const id = toastManager.add(options(input));
  return {
    id,
    dismiss: () => toastManager.close(id),
    update: (next: ToastOptions) => toastManager.update(id, options(next)),
  };
}

export function useToast() {
  const { toasts } = Toast.useToastManager();
  return { toasts, toast, dismiss: toastManager.close };
}
