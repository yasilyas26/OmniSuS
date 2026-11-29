import "server-only";

import { sendDirect } from "@/server/mailer";
import { type N8nEvent, notifyN8n } from "@/server/n8n";

/** Pakai n8n bila aktif dan menerima; bila tidak, aplikasi mengirim email sendiri lewat SMTP. */
export async function deliver(payload: N8nEvent) {
  if (!(await notifyN8n(payload))) await sendDirect(payload);
}
