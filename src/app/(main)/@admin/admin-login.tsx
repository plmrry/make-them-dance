"use client";

import { Button } from "@base-ui/react/button";
import { Field } from "@base-ui/react/field";
import { Form } from "@base-ui/react/form";
import React from "react";
import type { unlockAdmin } from "./admin-session";

export function AdminLogin(props: { unlockAction: unlockAdmin }) {
  const [showLogin, setShowLogin] = React.useState(false);
  const [message, action, pending] = React.useActionState(
    props.unlockAction,
    "",
  );

  if (!showLogin)
    return (
      <Button
        className="cursor-pointer rounded-xl px-4 py-2 outline outline-muted-foreground"
        data-button-metric="admin_open"
        onClick={() => setShowLogin(true)}
        type="button"
      >
        Admin
      </Button>
    );

  return (
    <Form action={action} className="grid w-full max-w-sm gap-4">
      <Field.Root className="sr-only" name="username">
        <Field.Label className="sr-only">Admin Username</Field.Label>
        <Field.Control className="sr-only" type="text" />
      </Field.Root>
      <Field.Root className="grid gap-2" name="password">
        <Field.Label>Password</Field.Label>
        <Field.Control
          aria-invalid={Boolean(message)}
          autoComplete="current-password"
          autoFocus
          className="rounded-xl border border-muted-foreground bg-background px-4 py-2"
          maxLength={1024}
          required
          type="password"
        />
        {message ? (
          <Field.Error
            className="text-sm text-red-700 dark:text-red-400"
            match
            role="alert"
          >
            {message}
          </Field.Error>
        ) : null}
      </Field.Root>
      <Button
        className="rounded-xl py-2 outline outline-muted-foreground enabled:cursor-pointer disabled:opacity-30"
        data-button-metric="admin_login"
        disabled={pending}
        type="submit"
      >
        {pending ? "Logging in…" : "Login"}
      </Button>
    </Form>
  );
}
export type AdminLogin = typeof AdminLogin;
