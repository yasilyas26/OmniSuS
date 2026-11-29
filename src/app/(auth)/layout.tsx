import { Logo } from "@/components/marketing/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
      <ThemeToggle className="absolute right-4 top-4" />
      <Logo />
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}
