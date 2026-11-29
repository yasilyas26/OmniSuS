"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { cancelInvitationAction, removeEmployeeAction, setEmployeeStatusAction } from "../actions";

type Props =
  | { kind: "employee"; membershipId: string; name: string; status: "ACTIVE" | "DISABLED" }
  | { kind: "invitation"; invitationId: string };

type ConfirmProps = {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  destructive?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onConfirm: () => void;
};

function ConfirmDialog(props: ConfirmProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogTrigger asChild>{props.trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
          <DialogDescription>{props.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => props.onOpenChange(false)}>
            Batal
          </Button>
          <Button
            variant={props.destructive ? "destructive" : "default"}
            disabled={props.isPending}
            onClick={props.onConfirm}
          >
            {props.isPending ? props.pendingLabel : props.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EmployeeRowActions(props: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const run = (action: () => ReturnType<typeof cancelInvitationAction>, onDone?: () => void) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      onDone?.();
      router.refresh();
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {props.kind === "invitation" ? (
          <Button
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => run(() => cancelInvitationAction({ invitationId: props.invitationId }))}
          >
            {isPending ? "Memproses…" : "Batalkan"}
          </Button>
        ) : (
          <>
            <ConfirmDialog
              open={statusOpen}
              onOpenChange={setStatusOpen}
              isPending={isPending}
              trigger={
                <Button variant="outline" size="sm" disabled={isPending}>
                  {props.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}
                </Button>
              }
              title={
                props.status === "ACTIVE"
                  ? `Nonaktifkan ${props.name}?`
                  : `Aktifkan kembali ${props.name}?`
              }
              description={
                props.status === "ACTIVE"
                  ? "Karyawan ini tidak bisa masuk dan mengisi kuesioner sampai diaktifkan lagi. Datanya tetap tersimpan."
                  : "Karyawan ini bisa masuk dan mengisi kuesioner lagi."
              }
              confirmLabel={props.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}
              pendingLabel="Memproses…"
              onConfirm={() =>
                run(
                  () =>
                    setEmployeeStatusAction({
                      membershipId: props.membershipId,
                      status: props.status === "ACTIVE" ? "DISABLED" : "ACTIVE",
                    }),
                  () => setStatusOpen(false),
                )
              }
            />
            <ConfirmDialog
              destructive
              open={deleteOpen}
              onOpenChange={setDeleteOpen}
              isPending={isPending}
              trigger={
                <Button variant="destructive" size="sm" disabled={isPending}>
                  Hapus
                </Button>
              }
              title={`Hapus ${props.name}?`}
              description="Akun karyawan ini dihapus permanen dan tidak bisa dikembalikan. Jawabannya pada periode yang belum ditutup ikut terhapus; skor periode yang sudah ditutup tidak berubah. Email-nya bisa diundang lagi nanti. Bila hanya ingin menutup aksesnya sementara, pakai Nonaktifkan."
              confirmLabel="Hapus permanen"
              pendingLabel="Menghapus…"
              onConfirm={() =>
                run(
                  () => removeEmployeeAction({ membershipId: props.membershipId }),
                  () => setDeleteOpen(false),
                )
              }
            />
          </>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
