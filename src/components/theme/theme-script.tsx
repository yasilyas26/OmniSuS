import { THEME_KEY } from "@/lib/theme";

/**
 * Menentukan tema sebelum halaman dicat agar tidak berkedip. Tanpa pilihan tersimpan (atau
 * bernilai "system"), tema mengikuti pengaturan perangkat lewat prefers-color-scheme.
 * Halaman publik (/id, /en) selalu terang.
 */
const SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});var m=/^[/](id|en)([/]|$)/.test(location.pathname);var d=!m&&(t==="dark"||((t===null||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches));document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
