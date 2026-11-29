import { CATEGORY_LABELS, type ResultCategory } from "@/lib/categories";

export type RenderedEmail = { subject: string; html: string; text: string };

const BRAND = "OmniSUS";
const INK = "#0f172a";
const MUTED = "#64748b";
// Biru merek OmniSUS: padanan hex dari --primary dashboard (oklch(0.42 0.13 258)).
const BRAND_COLOR = "#174a92";
const BRAND_SOFT = "#ebf4ff";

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

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function layout(params: { preheader: string; accent: string; body: string }) {
  const { preheader, accent, body } = params;
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${INK};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
<tr><td style="background:${accent};padding:22px 32px;">
<span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:.3px;">${BRAND}</span>
<span style="font-size:12px;color:#ffffffcc;margin-left:10px;">Penilaian kesehatan UMKM</span>
</td></tr>
<tr><td style="padding:32px;">${body}</td></tr>
<tr><td style="padding:20px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.6;color:${MUTED};">
Email ini dikirim otomatis oleh ${BRAND}. Jangan membalas email ini.<br>
Jawaban individual karyawan tidak pernah ditampilkan, hanya skor gabungan.
</td></tr>
</table>
</td></tr></table></body></html>`;
}

function button(label: string, href: string, color: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 4px;"><tr><td style="background:${color};border-radius:8px;">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

const greeting = (name: string) =>
  `<p style="margin:0 0 14px;font-size:16px;">Halo ${escapeHtml(name || "Anda")},</p>`;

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
