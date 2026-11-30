"use client";

import { useLayoutEffect } from "react";

import { THEME_KEY } from "@/lib/theme";

/**
 * Halaman publik selalu terang. Kelas "dark" ada di <html> dan bertahan saat pindah halaman,
 * jadi dicabut di sini dan dikembalikan sesuai pilihan pengguna begitu keluar dari halaman publik.
 */
export function ForceLightTheme() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark");
    return () => {
      try {
        const stored = window.localStorage.getItem(THEME_KEY);
        const dark =
          stored === "dark" ||
          (stored !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
        root.classList.toggle("dark", dark);
      } catch {
        /* storage tidak tersedia: biarkan terang */
      }
    };
  }, []);
  return null;
}
