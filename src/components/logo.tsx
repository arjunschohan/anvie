import { cn } from "@/lib/utils";

/**
 * PLACEHOLDER logo — a neutral monogram until the official RRS logo is
 * provided. To replace: put the logo at public/logo.svg, render it here
 * with next/image, and run `pnpm icons` to regenerate the app icons.
 */
export function Logo({ className, title }: { className?: string; title: string }) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label={title} className={cn("size-10 shrink-0", className)}>
      <circle cx="32" cy="32" r="31" fill="var(--primary)" />
      <circle
        cx="32"
        cy="32"
        r="26"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />
      <text
        x="32"
        y="38"
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="17"
        fontWeight="700"
        letterSpacing="1"
        fill="var(--primary-foreground)"
      >
        RRS
      </text>
    </svg>
  );
}
