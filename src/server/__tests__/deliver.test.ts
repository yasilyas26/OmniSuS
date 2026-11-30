import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ notifyN8n: vi.fn(), sendDirect: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("../n8n", () => ({ notifyN8n: mocks.notifyN8n }));
vi.mock("../mailer", () => ({ sendDirect: mocks.sendDirect }));

import { deliver } from "../deliver";

const payload = {
  event: "assessment.opened",
  assessmentId: "a",
  assessmentLabel: "Q4",
  businessName: "B",
  link: "l",
  recipient: { email: "a@x.id", name: "A" },
  email: { subject: "s", html: "h", text: "t" },
} as const;

describe("deliver", () => {
  beforeEach(() => vi.clearAllMocks());

  it("memakai n8n bila n8n menerima, tanpa SMTP", async () => {
    mocks.notifyN8n.mockResolvedValue(true);
    await deliver(payload);
    expect(mocks.sendDirect).not.toHaveBeenCalled();
  });

  it("jatuh ke SMTP bila n8n tidak menerima", async () => {
    mocks.notifyN8n.mockResolvedValue(false);
    await deliver(payload);
    expect(mocks.sendDirect).toHaveBeenCalledWith(payload);
  });
});
