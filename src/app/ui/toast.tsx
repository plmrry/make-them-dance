"use client";

import type React from "react";
import { Toast as Primitive } from "@base-ui/react/toast";

export const Toast = Primitive.Root;
export const ToastTitle = Primitive.Title;
export const ToastDescription = Primitive.Description;
export const ToastClose = Primitive.Close;
export const ToastAction = Primitive.Action;
export const ToastViewport = Primitive.Viewport;
export const ToastProvider = Primitive.Provider;
export type ToastProps = React.ComponentProps<typeof Toast>;
export type ToastActionElement = React.ReactElement<
  React.ComponentProps<typeof ToastAction>
>;
