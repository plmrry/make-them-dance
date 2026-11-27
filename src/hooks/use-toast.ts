"use client";

import type React from "react";
import { Toast } from "@base-ui/react/toast";

type ToastOptions = {
  action?: React.ReactNode;
  description?: React.ReactNode;
  duration?: number;
  title?: React.ReactNode;
  variant?: "default" | "destructive";
};
export const toastManager = Toast.createToastManager<{
  action?: React.ReactNode;
}>();

function options({ action, duration, variant, ...rest }: ToastOptions) {
  return { ...rest, data: { action }, timeout: duration, type: variant };
}

export function toast(input: ToastOptions) {
  const id = toastManager.add(options(input));
  return {
    dismiss: () => toastManager.close(id),
    id,
    update: (next: ToastOptions) => toastManager.update(id, options(next)),
  };
}

export function useToast() {
  const { toasts } = Toast.useToastManager();
  return { dismiss: toastManager.close, toast, toasts };
}
