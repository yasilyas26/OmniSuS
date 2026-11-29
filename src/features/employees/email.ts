import {
  BRAND,
  BRAND_COLOR,
  BRAND_SOFT,
  type RenderedEmail,
  button,
  escapeHtml,
  greeting,
  layout,
} from "@/lib/email-layout";

/** Email undangan: tautan sekali pakai untuk karyawan menetapkan kata sandinya sendiri. */
export function invitationEmail(params: {
  name: string;
  businessName: string;
  link: string;
  expiresAt: Date;
}): RenderedEmail {
  const until = params.expiresAt.toLocaleDateString("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  });
  const subject = `Undangan bergabung ke ${params.businessName} di ${BRAND}`;
  const html = layout({
    preheader: `Anda diundang ke ${params.businessName}.`,
    accent: BRAND_COLOR,
    body: `${greeting(params.name)}
<h1 style="margin:0 0 12px;font-size:22px;">Anda diundang bergabung</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#334155;"><strong>${escapeHtml(params.businessName)}</strong> mengundang Anda mengisi kuesioner penilaian di ${BRAND}. Buat kata sandi Anda sendiri untuk mulai.</p>
${button("Terima undangan", params.link, BRAND_COLOR)}
<p style="margin:20px 0 0;padding:14px 16px;background:${BRAND_SOFT};border-radius:8px;font-size:14px;line-height:1.6;color:${BRAND_COLOR};">Tautan berlaku sampai ${escapeHtml(until)} dan hanya bisa dipakai sekali. Jangan dibagikan ke orang lain.</p>`,
  });
  const text = `Halo ${params.name},\n\n${params.businessName} mengundang Anda mengisi kuesioner di ${BRAND}.\nBuat kata sandi Anda di sini (berlaku sampai ${until}, sekali pakai):\n${params.link}\n\n${BRAND}`;
  return { subject, html, text };
}
