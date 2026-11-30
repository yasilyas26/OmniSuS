import { CATEGORY_LABELS, type ResultCategory } from "@/lib/categories";
import {
  BRAND,
  BRAND_COLOR,
  BRAND_SOFT,
  MUTED,
  type RenderedEmail,
  button,
  escapeHtml,
  greeting,
  layout,
} from "@/lib/email-layout";

// Hijau = sehat, kuning = cukup, merah = perlu perhatian.
const CATEGORY_STYLE: Record<ResultCategory, { color: string; soft: string; message: string }> = {
  HEALTHY: {
    color: "#16a34a",
    soft: "#f0fdf4",
    message: "Kondisi bisnis Anda sehat. Pertahankan kebiasaan yang sudah berjalan baik.",
  },
  FAIR: {
    color: "#d97706",
    soft: "#fffbeb",
    message: "Kondisi cukup baik, namun masih ada area yang bisa diperkuat.",
  },
  AT_RISK: {
    color: "#dc2626",
    soft: "#fef2f2",
    message:
      "Ada beberapa area yang perlu segera diperhatikan. Mulai dari dimensi dengan skor terendah.",
  },
};

export function surveySubmittedEmail(params: {
  name: string;
  assessmentLabel: string;
  submittedAt: Date;
}): RenderedEmail {
  const when = params.submittedAt.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });
  const subject = `Kuesioner "${params.assessmentLabel}" sudah kami terima`;
  const html = layout({
    preheader: "Jawaban Anda sudah tersimpan.",
    accent: BRAND_COLOR,
    body: `${greeting(params.name)}
<h1 style="margin:0 0 12px;font-size:22px;">Jawaban Anda sudah kami terima</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Terima kasih sudah mengisi kuesioner penilaian <strong>${escapeHtml(params.assessmentLabel)}</strong> pada ${escapeHtml(when)} WIB.</p>
<p style="margin:0;padding:14px 16px;background:${BRAND_SOFT};border-radius:8px;font-size:14px;line-height:1.6;color:${BRAND_COLOR};">Jawaban yang sudah dikirim final tidak dapat diubah.</p>`,
  });
  const text = `Halo ${params.name},\n\nTerima kasih, jawaban kuesioner "${params.assessmentLabel}" sudah kami terima pada ${when} WIB.\nJawaban yang sudah dikirim final tidak dapat diubah.\n\n${BRAND}`;
  return { subject, html, text };
}

export function assessmentOpenedEmail(params: {
  name: string;
  businessName: string;
  assessmentLabel: string;
  link: string;
}): RenderedEmail {
  const subject = `Periode penilaian "${params.assessmentLabel}" dibuka, mohon isi kuesioner`;
  const html = layout({
    preheader: "Luangkan beberapa menit untuk mengisi kuesioner.",
    accent: BRAND_COLOR,
    body: `${greeting(params.name)}
<h1 style="margin:0 0 12px;font-size:22px;">Mohon isi kuesioner penilaian</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;"><strong>${escapeHtml(params.businessName)}</strong> baru membuka periode penilaian <strong>${escapeHtml(params.assessmentLabel)}</strong>. Silakan isi kuesionernya selagi periode masih terbuka.</p>
<p style="margin:0;padding:14px 16px;background:${BRAND_SOFT};border-radius:8px;font-size:14px;line-height:1.6;color:${BRAND_COLOR};">Jawaban Anda bersifat rahasia dan tidak ditampilkan per orang kepada pemilik.</p>
${button("Isi kuesioner sekarang", params.link, BRAND_COLOR)}`,
  });
  const text = `Halo ${params.name},

${params.businessName} membuka periode penilaian "${params.assessmentLabel}". Mohon isi kuesionernya:
${params.link}

Jawaban Anda bersifat rahasia dan tidak ditampilkan per orang kepada pemilik.

${BRAND}`;
  return { subject, html, text };
}

export function allSubmittedEmail(params: {
  name: string;
  businessName: string;
  assessmentLabel: string;
  link: string;
}): RenderedEmail {
  const subject = `Semua kuesioner "${params.assessmentLabel}" sudah terisi`;
  const html = layout({
    preheader: "Periode siap ditutup untuk melihat hasil.",
    accent: BRAND_COLOR,
    body: `${greeting(params.name)}
<h1 style="margin:0 0 12px;font-size:22px;">Semua kuesioner sudah terisi</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;">Pemilik dan seluruh karyawan <strong>${escapeHtml(params.businessName)}</strong> sudah mengirim kuesioner untuk periode <strong>${escapeHtml(params.assessmentLabel)}</strong>. Tutup periode untuk melihat skor dan rekomendasinya.</p>
${button("Buka halaman penilaian", params.link, BRAND_COLOR)}`,
  });
  const text = `Halo ${params.name},\n\nPemilik dan seluruh karyawan ${params.businessName} sudah mengirim kuesioner "${params.assessmentLabel}".\nTutup periode untuk melihat hasilnya:\n${params.link}\n\n${BRAND}`;
  return { subject, html, text };
}

export type ResultEmailInput = {
  name: string;
  businessName: string;
  assessmentLabel: string;
  combinedScore: number;
  category: ResultCategory;
  ownerScore: number;
  employeeScore: number | null;
  dimensions: { name: string; score: number | null }[];
  link: string;
};

function dimensionBar(name: string, score: number) {
  const value = Math.round(score);
  const color = value >= 75 ? "#16a34a" : value >= 50 ? "#d97706" : "#dc2626";
  return `<tr><td style="padding:7px 0;font-size:14px;color:#334155;width:42%;">${escapeHtml(name)}</td>
<td style="padding:7px 0;"><div style="background:#e2e8f0;border-radius:99px;height:8px;"><div style="background:${color};width:${Math.min(100, value)}%;height:8px;border-radius:99px;"></div></div></td>
<td style="padding:7px 0 7px 12px;font-size:14px;font-weight:600;text-align:right;width:44px;">${value}</td></tr>`;
}

export function resultEmail(input: ResultEmailInput): RenderedEmail {
  const style = CATEGORY_STYLE[input.category];
  const label = CATEGORY_LABELS[input.category];
  const score = Math.round(input.combinedScore);
  const scored = input.dimensions.filter(
    (dimension): dimension is { name: string; score: number } => dimension.score !== null,
  );

  const employeeLine =
    input.employeeScore === null
      ? "Data karyawan belum cukup untuk ditampilkan."
      : `Skor karyawan ${Math.round(input.employeeScore)}`;

  const subject = `Hasil penilaian "${input.assessmentLabel}": ${label} (${score}/100)`;
  const html = layout({
    preheader: `Skor ${score}/100 - ${label}`,
    accent: style.color,
    body: `${greeting(input.name)}
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">Periode <strong>${escapeHtml(input.assessmentLabel)}</strong> untuk <strong>${escapeHtml(input.businessName)}</strong> sudah ditutup. Berikut hasilnya.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${style.soft};border:1px solid ${style.color}33;border-radius:12px;">
<tr><td align="center" style="padding:26px 16px;">
<div style="font-size:13px;letter-spacing:1px;text-transform:uppercase;color:${MUTED};">Skor gabungan</div>
<div style="font-size:56px;font-weight:800;line-height:1.1;color:${style.color};">${score}<span style="font-size:22px;color:${MUTED};font-weight:600;">/100</span></div>
<div style="display:inline-block;margin-top:8px;padding:5px 16px;border-radius:99px;background:${style.color};color:#ffffff;font-size:14px;font-weight:700;">${escapeHtml(label)}</div>
<p style="margin:14px 0 0;font-size:14px;line-height:1.5;color:#334155;">${style.message}</p>
</td></tr></table>
<p style="margin:14px 0 0;font-size:13px;color:${MUTED};text-align:center;">Skor pemilik ${Math.round(input.ownerScore)} &middot; ${escapeHtml(employeeLine)}</p>
${
  scored.length > 0
    ? `<h2 style="margin:28px 0 8px;font-size:16px;">Skor per dimensi</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${scored
        .map((dimension) => dimensionBar(dimension.name, dimension.score))
        .join("")}</table>`
    : ""
}
${button("Lihat hasil lengkap", input.link, style.color)}`,
  });

  const text = [
    `Halo ${input.name},`,
    "",
    `Periode "${input.assessmentLabel}" untuk ${input.businessName} sudah ditutup.`,
    `Skor gabungan: ${score}/100 (${label})`,
    `Skor pemilik ${Math.round(input.ownerScore)}. ${employeeLine}.`,
    "",
    ...scored.map((dimension) => `- ${dimension.name}: ${Math.round(dimension.score)}`),
    "",
    `Hasil lengkap: ${input.link}`,
    "",
    BRAND,
  ].join("\n");

  return { subject, html, text };
}
