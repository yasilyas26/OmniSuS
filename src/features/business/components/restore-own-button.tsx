"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { restoreOwnBusinessAction } from "../actions";

/** Tombol pemulihan untuk pemilik di halaman /umkm-dihapus. */
export function RestoreOwnBusinessButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const restore = () =>
    startTransition(async () => {
      setError(null);
      const result = await restoreOwnBusinessAction();
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-2">
      <Button onClick={restore} disabled={isPending}>
        {isPending ? "Memulihkan…" : "Pulihkan UMKM"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
