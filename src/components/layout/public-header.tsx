"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { subscriptionsEnabled } from "@/lib/site";

const navLinks = [
  { href: "/", label: "Writing" },
  { href: "/about", label: "About" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="container flex h-20 max-w-[1200px] items-center justify-between gap-4">
        <Link href="/" aria-label="Elsbeth's Quill home" className="hover:text-highlight">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 font-ui text-sm md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={cn(
                "transition-colors hover:text-highlight",
                pathname === link.href ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
          {subscriptionsEnabled && (
            <Button asChild variant="outline">
              <a href="#subscribe">Subscribe</a>
            </Button>
          )}
          {/* Readers never sign in; admins go to /login directly. */}
          {isAdmin && (
            <Button asChild>
              <Link href="/admin">Admin</Link>
            </Button>
          )}
          <ThemeToggle />
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" aria-hidden />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-background">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <div className="p-4">
                <Link href="/" className="mb-10 block">
                  <Logo />
                </Link>
                <nav aria-label="Main" className="flex flex-col gap-5 font-display text-3xl">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={pathname === link.href ? "page" : undefined}
                      className={cn(
                        "transition-colors hover:text-highlight",
                        pathname === link.href ? "text-highlight" : "text-foreground"
                      )}
                    >
                      {link.label}
                    </Link>
                  ))}
                  {subscriptionsEnabled && (
                    <a href="#subscribe" className="hover:text-highlight">
                      Subscribe
                    </a>
                  )}
                  {isAdmin && (
                    <Link href="/admin" className="hover:text-highlight">
                      Admin
                    </Link>
                  )}
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
