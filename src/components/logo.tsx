import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  // Just the mark, without the name beside it.
  markOnly?: boolean;
};

// The mark (burgundy on light, rose on dark, where burgundy would vanish)
// with the name set in the display serif. The mark is decorative: the name
// beside it, or the link's own label, says what it is.
export function Logo({ className, markOnly = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-foreground", className)}>
      <Image
        src="/brand/logo-mark.svg"
        alt=""
        aria-hidden
        width={26}
        height={40}
        className="h-10 w-auto dark:hidden"
      />
      <Image
        src="/brand/logo-mark-dark.svg"
        alt=""
        aria-hidden
        width={26}
        height={40}
        className="hidden h-10 w-auto dark:block"
      />
      {!markOnly && (
        <span className="font-display text-[28px] leading-none tracking-tight">
          Elsbeth&apos;s Quill
        </span>
      )}
    </span>
  );
}
