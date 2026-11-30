import "server-only";

import { env } from "@/env";
import type { RenderedEmail } from "@/lib/email-layout";

const TIMEOUT_MS = 5000;

type Recipient = { email: string; name: string };

export type { RenderedEmail };

export type N8nEvent = (
  | {
      event: "survey.submitted";
      assessmentId: string;
      assessmentLabel: string;
      role: string;
      submittedAt: string;
      recipient: Recipient;
    }
  | {
      event: "assessment.all_submitted";
      assessmentId: string;
      assessmentLabel: string;
      businessName: string;
      link: string;
      recipient: Recipient;
    }
  | {
      event: "employee.invited";
      businessName: string;
      link: string;
      expiresAt: string;
      recipient: Recipient;
    }
  | {
      event: "assessment.opened";
      assessmentId: string;
      assessmentLabel: string;
      businessName: string;
      link: string;
      recipient: Recipient;
    }
  | {
      event: "assessment.closed";
      assessmentId: string;
      assessmentLabel: string;
      businessName: string;
      link: string;
      recipient: Recipient;
    }
) & { email: RenderedEmail };

/**
 * Kirim event ke webhook n8n. Mengembalikan true hanya bila n8n menerima; false bila tidak
 * dikonfigurasi, tidak terjangkau, atau menolak, supaya pemanggil bisa memakai cadangan.
 */
export async function notifyN8n(payload: N8nEvent): Promise<boolean> {
  if (!env.N8N_WEBHOOK_URL) return false;

  try {
    const response = await fetch(env.N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.N8N_WEBHOOK_SECRET ? { "x-api-key": env.N8N_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) console.error(`Webhook n8n gagal: HTTP ${response.status}`);
    return response.ok;
  } catch (error) {
    console.error("Webhook n8n tidak terjangkau:", error instanceof Error ? error.message : error);
    return false;
  }
}
