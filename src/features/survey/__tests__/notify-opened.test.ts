import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  deliver: vi.fn(),
  getForMember: vi.fn(),
  findOwnerContact: vi.fn(),
  findActiveEmployeeContacts: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/env", () => ({ env: { APP_URL: "https://app.test", OWNER_WEIGHT: 0.5 } }));
vi.mock("@/server/deliver", () => ({ deliver: mocks.deliver }));
vi.mock("@/features/assessments", () => ({
  assessmentsService: { getForMember: mocks.getForMember },
}));
vi.mock("@/features/results", () => ({ resultsService: {} }));
vi.mock("../repository", () => ({
  findOwnerContact: mocks.findOwnerContact,
  findActiveEmployeeContacts: mocks.findActiveEmployeeContacts,
  findUserContact: vi.fn(),
}));

import type { Member } from "@/server/member";

import { notifyAssessmentOpened } from "../notify";

const member = { userId: "o1", businessId: "b1", role: "OWNER" } as unknown as Member;

describe("notifyAssessmentOpened", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getForMember.mockResolvedValue({ label: "Q4 2026" });
    mocks.findOwnerContact.mockResolvedValue({
      email: "o@x.id",
      name: "Owner",
      businessName: "Warung Maju",
      businessEmail: null,
    });
    mocks.deliver.mockResolvedValue(undefined);
  });

  it("mengirim ajakan ke setiap karyawan aktif, bukan ke pemilik", async () => {
    mocks.findActiveEmployeeContacts.mockResolvedValue([
      { email: "a@x.id", name: "Ani" },
      { email: "b@x.id", name: "Budi" },
    ]);
    await notifyAssessmentOpened(member, "as1");

    expect(mocks.deliver).toHaveBeenCalledTimes(2);
    const first = mocks.deliver.mock.calls[0]![0];
    expect(first.event).toBe("assessment.opened");
    expect(first.recipient).toEqual({ email: "a@x.id", name: "Ani" });
    expect(first.link).toBe("https://app.test/penilaian");
    expect(first.email.subject).toContain("Q4 2026");
    expect(first.email.html).toContain("Warung Maju");
    expect(first.email.text).toContain("https://app.test/penilaian");
  });

  it("tidak mengirim apa pun bila tidak ada karyawan", async () => {
    mocks.findActiveEmployeeContacts.mockResolvedValue([]);
    await notifyAssessmentOpened(member, "as1");
    expect(mocks.deliver).not.toHaveBeenCalled();
  });

  it("satu kegagalan kirim tidak menghentikan penerima lain dan tidak melempar", async () => {
    mocks.findActiveEmployeeContacts.mockResolvedValue([
      { email: "a@x.id", name: "Ani" },
      { email: "b@x.id", name: "Budi" },
    ]);
    mocks.deliver.mockRejectedValueOnce(new Error("boom"));
    await expect(notifyAssessmentOpened(member, "as1")).resolves.toBeUndefined();
    expect(mocks.deliver).toHaveBeenCalledTimes(2);
  });
});
