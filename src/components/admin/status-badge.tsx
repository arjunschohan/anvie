import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";

const VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  active: "default",
  lifetime: "default",
  prospect: "outline",
  pending: "secondary",
  lapsed: "secondary",
  deceased: "outline",
  left: "outline",
};

export function StatusBadge({ status }: { status: string }) {
  const t = useTranslations("member.status");
  return <Badge variant={VARIANT[status] ?? "outline"}>{t(status as "active")}</Badge>;
}
