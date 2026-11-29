/** Email yang sudah dirender aplikasi; n8n hanya mengirimkannya apa adanya. */
export type RenderedEmail = { subject: string; html: string; text: string };

export const BRAND = "OmniSUS";
export const INK = "#0f172a";
export const MUTED = "#64748b";
// Biru merek OmniSUS: padanan hex dari --primary dashboard (oklch(0.42 0.13 258)).
export const BRAND_COLOR = "#174a92";
export const BRAND_SOFT = "#ebf4ff";

export const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function layout(params: { preheader: string; accent: string; body: string }) {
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

export function button(label: string, href: string, color: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 4px;"><tr><td style="background:${color};border-radius:8px;">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

export const greeting = (name: string) =>
  `<p style="margin:0 0 14px;font-size:16px;">Halo ${escapeHtml(name || "Anda")},</p>`;
