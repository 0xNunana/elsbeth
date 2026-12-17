import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
};

// The Night Ink wordmark: just the name, set in the display serif.
export function Logo({ className }: LogoProps) {
  return (
    <span
      className={cn(
        "font-display text-[28px] leading-none tracking-tight text-foreground",
        className
      )}
    >
      Elsbeth&apos;s Quill
    </span>
  );
}
