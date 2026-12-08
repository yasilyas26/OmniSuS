"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { toActionResult } from "@/lib/action";
import { AppError } from "@/lib/errors";
import { requireMembership } from "@/server/guards";

import { notifySurveySubmitted } from "./notify";
import { submitSurveySchema } from "./schemas";
import { type DemoPreset, surveyService } from "./service";

/** Dipakai untuk simpan draf (`final: false`) maupun kirim final (`final: true`). */
export async function saveSurveyAction(input: unknown) {
  return toActionResult(async () => {
    const member = await requireMembership();
    const data = submitSurveySchema.parse(input);
    await surveyService.save(member, data);
    if (data.final) {
      after(() => notifySurveySubmitted(member, data.assessmentId));
      revalidatePath("/dashboard");
      revalidatePath("/penilaian");
    }
  });
}

/** Halaman demo tersembunyi `/26`: isi dan kirim kuesioner sekali klik. */
export async function demoFillSurveyAction(preset: DemoPreset) {
  const member = await requireMembership();
  let message: string;
  try {
    const assessmentId = await surveyService.demoFill(member, preset);
    after(() => notifySurveySubmitted(member, assessmentId));
    revalidatePath("/dashboard");
    revalidatePath("/penilaian");
    message = "ok";
  } catch (error) {
    message = error instanceof AppError ? error.message : "Gagal mengisi kuesioner.";
  }
  redirect(`/26?status=${encodeURIComponent(message)}`);
}
