import "server-only";

import nodemailer from "nodemailer";

import { env } from "@/env";

import type { N8nEvent } from "./n8n";

/** Kirim email langsung lewat SMTP. Dipakai sebagai cadangan saat n8n tidak tersedia. */
async function sendDirect(payload: N8nEvent): Promise<void> {
  if (!env.SMTP_HOST || !env.MAIL_FROM) {
    console.error("Email dilewati: n8n tidak tersedia dan SMTP_HOST/MAIL_FROM belum diisi.");
    return;
  }

  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });

  try {
    await transport.sendMail({
      from: env.MAIL_FROM,
      to: payload.recipient.email,
      subject: payload.email.subject,
      html: payload.email.html,
      text: payload.email.text,
    });
  } catch (error) {
    console.error("Email SMTP gagal:", error instanceof Error ? error.message : error);
  }
}

export { sendDirect };
