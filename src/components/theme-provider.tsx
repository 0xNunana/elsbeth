"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

// Follows the reader's device setting (light or dark) until they pick one with
// the header toggle; that choice is remembered in localStorage.
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
