import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockRpc, mockFrom, mockSelect, mockEq, mockIn, mockLimit, mockMaybeSingle } =
  vi.hoisted(() => {
    const mockMaybeSingle = vi.fn();
    const mockLimit = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
    const mockIn = vi.fn(() => ({ limit: mockLimit, maybeSingle: mockMaybeSingle }));
    const mockEq = vi.fn(() => ({ eq: mockEq, in: mockIn, limit: mockLimit, maybeSingle: mockMaybeSingle }));
    const mockSelect = vi.fn(() => ({ eq: mockEq }));
    const mockFrom = vi.fn(() => ({ select: mockSelect }));
    const mockRpc = vi.fn();
    const mockGetUser = vi.fn();
    return {
      mockGetUser,
      mockRpc,
      mockFrom,
      mockSelect,
      mockEq,
      mockIn,
      mockLimit,
      mockMaybeSingle,
    };
  });

vi.mock("../../supabase", () => ({
  supabase: {
    auth: { getUser: mockGetUser },
    rpc: mockRpc,
    from: mockFrom,
  },
}));

import { dispatchNotification, notifyUser, resolveDirectManagerId } from "../notifications";

describe("notifications helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("dispatchNotification calls create_notification RPC", async () => {
    mockRpc.mockResolvedValue({ data: "nid", error: null });
    const client = { rpc: mockRpc };

    const result = await dispatchNotification(client, {
      userId: "11111111-1111-1111-1111-111111111111",
      type: "feedback",
      title: "Hello",
      description: "World",
      href: "/feedback",
    });

    expect(result).toEqual({ success: true });
    expect(mockRpc).toHaveBeenCalledWith("create_notification", {
      p_user_id: "11111111-1111-1111-1111-111111111111",
      p_type: "feedback",
      p_title: "Hello",
      p_description: "World",
      p_href: "/feedback",
    });
  });

  it("notifyUser skips self-notifications", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "11111111-1111-1111-1111-111111111111" } },
      error: null,
    });

    const result = await notifyUser({
      userId: "11111111-1111-1111-1111-111111111111",
      type: "objective",
      title: "Self",
      description: "Should skip",
    });

    expect(result.success).toBe(false);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("notifyUser requires authentication", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    const result = await notifyUser({
      userId: "22222222-2222-2222-2222-222222222222",
      type: "objective",
      title: "Needs auth",
      description: "Blocked",
    });

    expect(result.success).toBe(false);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("resolveDirectManagerId returns manager when present", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: { manager_id: "33333333-3333-3333-3333-333333333333" },
      error: null,
    });

    const managerId = await resolveDirectManagerId("11111111-1111-1111-1111-111111111111");
    expect(managerId).toBe("33333333-3333-3333-3333-333333333333");
    expect(mockFrom).toHaveBeenCalledWith("reporting_relationships");
  });
});
