"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { copyPhones } from "./actions";

export function CopyPhonesButton({ memberIds }: { memberIds: string[] }) {
  const t = useTranslations("members");
  const tAuth = useTranslations("auth");
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-1">
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        disabled={pending || memberIds.length === 0}
        title={t("copyPhonesHelp")}
        onClick={() =>
          start(async () => {
            const result = await copyPhones(memberIds);
            if ("error" in result) {
              setStatus(tAuth("genericError"));
              return;
            }
            try {
              await navigator.clipboard.writeText(result.phones.join("\n"));
              setStatus(t("phonesCopied", { count: result.phones.length }));
            } catch {
              setStatus(tAuth("genericError"));
            }
          })
        }
      >
        {t("copyPhones")}
      </Button>
      <p className="text-muted-foreground text-xs" aria-live="polite">
        {status ?? t("copyPhonesHelp")}
      </p>
    </div>
  );
}
