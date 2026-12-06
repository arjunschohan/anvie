import { signOut } from "@/app/[locale]/(auth)/actions";
import { Button } from "@/components/ui/button";

export function SignOutButton({
  locale,
  label,
  variant = "outline",
}: {
  locale: string;
  label: string;
  variant?: "outline" | "ghost";
}) {
  return (
    <form action={signOut}>
      <input type="hidden" name="locale" value={locale} />
      <Button type="submit" variant={variant} className="min-h-11">
        {label}
      </Button>
    </form>
  );
}
