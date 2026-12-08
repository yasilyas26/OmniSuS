import "server-only";

import { env } from "@/env";
import { assessmentsService } from "@/features/assessments";
import { resultsService } from "@/features/results";
import { deliver } from "@/server/deliver";
import type { Member } from "@/server/member";
import type { AssessmentInsights } from "@/server/n8n";

import {
  allSubmittedEmail,
  assessmentOpenedEmail,
  resultEmail,
  surveySubmittedEmail,
} from "./email";
import { findActiveEmployeeContacts, findOwnerContact, findUserContact } from "./repository";

/**
 * Penerima email yang ditujukan ke pemilik: pemilik sendiri, ditambah email usaha bila diisi dan
 * berbeda dari email pemilik (tanpa membedakan huruf besar/kecil), supaya tidak terkirim dobel.
 */
function ownerRecipients(owner: {
  email: string;
  name: string;
  businessName: string;
  businessEmail: string | null;
}) {
  const recipients = [{ email: owner.email, name: owner.name }];
  if (owner.businessEmail && owner.businessEmail.toLowerCase() !== owner.email.toLowerCase()) {
    recipients.push({ email: owner.businessEmail, name: owner.businessName });
  }
  return recipients;
}

/**
 * Notifikasi setelah kuesioner dikirim final: konfirmasi ke pengisi, dan pemberitahuan ke
 * pemilik saat pemilik + semua karyawan aktif sudah selesai. Isi jawaban/skor tidak dikirim.
 * Dipanggil lewat `after()`, jadi kegagalan di sini tidak boleh membatalkan pengiriman kuesioner.
 */
export async function notifySurveySubmitted(member: Member, assessmentId: string) {
  try {
    const [assessment, self] = await Promise.all([
      assessmentsService.getForMember(member, assessmentId),
      findUserContact(member.userId),
    ]);

    if (self) {
      const submittedAt = new Date();
      await deliver({
        email: surveySubmittedEmail({
          name: self.name,
          assessmentLabel: assessment.label,
          submittedAt,
        }),
        event: "survey.submitted",
        assessmentId,
        assessmentLabel: assessment.label,
        role: member.role,
        submittedAt: submittedAt.toISOString(),
        recipient: self,
      });
    }

    if (!(await assessmentsService.isFullySubmitted(member.businessId, assessmentId))) return;
    const owner = await findOwnerContact(member.businessId);
    if (!owner) return;

    const link = `${env.APP_URL}/penilaian`;
    for (const recipient of ownerRecipients(owner)) {
      await deliver({
        email: allSubmittedEmail({
          name: recipient.name,
          businessName: owner.businessName,
          assessmentLabel: assessment.label,
          link,
        }),
        event: "assessment.all_submitted",
        assessmentId,
        assessmentLabel: assessment.label,
        businessName: owner.businessName,
        link,
        recipient,
      });
    }
  } catch (error) {
    console.error("Notifikasi n8n dilewati:", error instanceof Error ? error.message : error);
  }
}

/**
 * Ajakan mengisi kuesioner ke semua karyawan aktif saat pemilik membuka periode. Pemilik tidak
 * diberi email karena dialah yang membuka. Dipanggil lewat `after()`; kegagalan tidak boleh
 * membatalkan pembukaan periode, dan satu penerima gagal tidak menghentikan yang lain.
 */
export async function notifyAssessmentOpened(member: Member, assessmentId: string) {
  try {
    const [assessment, owner, employees] = await Promise.all([
      assessmentsService.getForMember(member, assessmentId),
      findOwnerContact(member.businessId),
      findActiveEmployeeContacts(member.businessId),
    ]);
    if (!owner) return;

    const link = `${env.APP_URL}/penilaian`;
    for (const recipient of employees) {
      try {
        await deliver({
          event: "assessment.opened",
          assessmentId,
          assessmentLabel: assessment.label,
          businessName: owner.businessName,
          link,
          recipient,
          email: assessmentOpenedEmail({
            name: recipient.name,
            businessName: owner.businessName,
            assessmentLabel: assessment.label,
            link,
          }),
        });
      } catch (error) {
        console.error("Email ajakan dilewati:", error instanceof Error ? error.message : error);
      }
    }
  } catch (error) {
    console.error(
      "Notifikasi periode dibuka dilewati:",
      error instanceof Error ? error.message : error,
    );
  }
}

/** Skor satu dimensi: bobot owner/karyawan sama dengan skor gabungan; salah satu kosong → pakai yang ada. */
function blendDimension(owner: number | null, employee: number | null) {
  if (owner === null) return employee;
  if (employee === null) return owner;
  return owner * env.OWNER_WEIGHT + employee * (1 - env.OWNER_WEIGHT);
}

/**
 * Email hasil untuk owner setelah periode ditutup (skor baru ada saat itu). Hanya skor
 * gabungan dan per dimensi; jawaban individual tidak pernah disertakan.
 */
export async function notifyAssessmentClosed(member: Member, assessmentId: string) {
  try {
    const [view, owner] = await Promise.all([
      resultsService.getForOwner(member, assessmentId),
      findOwnerContact(member.businessId),
    ]);
    if (!view || !owner) return;

    const link = `${env.APP_URL}/penilaian`;
    const insights: AssessmentInsights = {
      combinedScore: view.summary.combinedScore,
      category: view.summary.category,
      ownerScore: view.summary.ownerScore,
      employeeScore: view.summary.employeeScore,
      employeeRespondents: view.summary.employeeRespondents,
      dimensions: view.dimensions.map((d) => ({
        name: d.name,
        score: blendDimension(d.ownerScore, d.employeeScore),
        gap: d.gap,
      })),
      crossChecks: view.crossChecks.flatMap((c) =>
        c.ownerValue !== null && c.employeeMean !== null
          ? [{ statement: c.statement, ownerValue: c.ownerValue, employeeMean: c.employeeMean }]
          : [],
      ),
    };
    for (const recipient of ownerRecipients(owner)) {
      await deliver({
        event: "assessment.closed",
        assessmentId,
        assessmentLabel: view.assessment.label,
        businessName: owner.businessName,
        link,
        recipient,
        insights,
        email: resultEmail({
          name: recipient.name,
          businessName: owner.businessName,
          assessmentLabel: view.assessment.label,
          combinedScore: view.summary.combinedScore,
          category: view.summary.category,
          ownerScore: view.summary.ownerScore,
          employeeScore: view.summary.employeeScore,
          dimensions: view.dimensions.map((d) => ({
            name: d.name,
            score: blendDimension(d.ownerScore, d.employeeScore),
          })),
          link,
        }),
      });
    }
  } catch (error) {
    console.error("Email hasil dilewati:", error instanceof Error ? error.message : error);
  }
}
