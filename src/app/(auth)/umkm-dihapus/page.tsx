import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogoutButton } from "@/features/auth";
import { RestoreOwnBusinessButton, businessService } from "@/features/business";
import { DELETION_GRACE_DAYS } from "@/lib/retention";
import { requireSession } from "@/server/guards";

export const metadata: Metadata = { title: "UMKM dihapus", robots: { index: false } };

export default async function BusinessDeletedPage() {
  const session = await requireSession();
  const status = await businessService.deletedStatusFor(session.user.id);
  // UMKM sudah pulih (atau tidak ada): tidak ada yang perlu dilakukan di sini.
  if (!status) redirect("/dashboard");

  const canRestore = status.isOwner && status.daysLeft > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>UMKM ini sudah dihapus</CardTitle>
        <CardDescription>
          {canRestore
            ? `Akses ke data usaha ditutup. Data masih tersimpan ${status.daysLeft} hari lagi (masa tenggang ${DELETION_GRACE_DAYS} hari). Pulihkan sekarang untuk membukanya kembali.`
            : `Akses ke data usaha ditutup. Data tersimpan ${DELETION_GRACE_DAYS} hari sejak dihapus; hubungi pemilik atau admin OmniSUS bila ingin memulihkannya.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {canRestore ? <RestoreOwnBusinessButton /> : null}
        <LogoutButton />
      </CardContent>
    </Card>
  );
}
