import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { demoFillSurveyAction } from "@/features/survey";
import { requireMembership } from "@/server/guards";

export const metadata: Metadata = { title: "Isi cepat kuesioner" };

const PRESETS = [
  { preset: "HEALTHY", label: "Sehat", hint: "Skor tinggi di semua faktor." },
  {
    preset: "NEUTRAL",
    label: "Netral",
    hint: "Cukup; pemilik: keuangan rendah, operasional sedang.",
  },
  { preset: "AT_RISK", label: "Tidak sehat", hint: "Skor rendah di semua faktor." },
] as const;

/** Halaman demo tersembunyi (tidak ada di menu): isi dan kirim kuesioner sekali klik. */
export default async function DemoFillPage({ searchParams }: PageProps<"/26">) {
  const member = await requireMembership();
  const { status } = await searchParams;
  const message = typeof status === "string" ? status : null;

  return (
    <>
      <PageHeader
        title="Isi cepat kuesioner"
        description={`Mengisi dan mengirim kuesioner ${member.role === "OWNER" ? "pemilik" : "karyawan"} pada periode yang sedang terbuka.`}
      />
      <div className="max-w-xl space-y-4">
        {message ? (
          <Alert role="status">
            <AlertDescription>
              {message === "ok" ? "Kuesioner berhasil diisi dan dikirim." : message}
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-3">
          {PRESETS.map(({ preset, label, hint }) => (
            <form key={preset} action={demoFillSurveyAction.bind(null, preset)}>
              <Button type="submit" className="h-auto w-full flex-col gap-1 py-3">
                <span>{label}</span>
                <span className="text-xs font-normal opacity-80">{hint}</span>
              </Button>
            </form>
          ))}
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard">Kembali ke dashboard</Link>
        </Button>
      </div>
    </>
  );
}
