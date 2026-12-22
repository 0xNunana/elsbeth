"use client";

import { useId, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ShareButtonProps = {
  // Path of the page to share, e.g. "/posts/abc". The origin comes from the
  // browser, so links are right on preview and production deployments alike.
  path: string;
  title: string;
  text?: string;
  className?: string;
};

// Opens the device's own share sheet where there is one (phones, most modern
// browsers); otherwise shows a small menu of share links and "Copy link".
export function ShareButton({ path, title, text, className }: ShareButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuId = useId();

  const url = () => new URL(path, window.location.origin).toString();

  const share = async () => {
    const data = { title, text, url: url() };
    if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        // The reader closed the share sheet: nothing to do.
        if (error instanceof DOMException && error.name === "AbortError") return;
        // Any other failure (e.g. not allowed here): fall back to the menu.
      }
    }
    setOpen((value) => !value);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      toast.success("Link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the link. Copy it from the address bar instead.");
    }
  };

  const links = () => {
    const u = encodeURIComponent(url());
    const t = encodeURIComponent(title);
    return [
      { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}` },
      { label: "X", href: `https://x.com/intent/post?text=${t}&url=${u}` },
      { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
      { label: "Email", href: `mailto:?subject=${t}&body=${encodeURIComponent(`${text ? `${text}\n\n` : ""}${url()}`)}` },
    ];
  };

  return (
    <div className={cn("flex flex-col items-start gap-3", className)}>
      <Button
        variant="outline"
        size="lg"
        onClick={share}
        aria-expanded={open}
        aria-controls={menuId}
      >
        <Share2 aria-hidden />
        Share
      </Button>
      {open && (
        <ul
          id={menuId}
          aria-label="Share options"
          className="flex flex-wrap gap-2 font-ui text-sm"
        >
          <li>
            <Button variant="outline" onClick={copy}>
              {copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </li>
          {links().map((link) => (
            <li key={link.label}>
              <Button variant="outline" asChild>
                <a
                  href={link.href}
                  target={link.label === "Email" ? undefined : "_blank"}
                  rel="noopener noreferrer"
                >
                  {link.label}
                  {link.label !== "Email" && <span className="sr-only"> (opens in a new tab)</span>}
                </a>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
