"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { FormMessage } from "@/components/forms/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { type AuthFormState, requestPasswordReset } from "../actions";

export function ForgotForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<AuthFormState, FormData>(requestPasswordReset, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <div className="space-y-2">
        <Label htmlFor="email">{t("email")}</Label>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
      </div>
      {state.error ? <FormMessage kind="error">{t(state.error as "genericError")}</FormMessage> : null}
      {state.message ? <FormMessage kind="success">{t(state.message as "linkSent")}</FormMessage> : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {t("sendLink")}
      </Button>
    </form>
  );
}
