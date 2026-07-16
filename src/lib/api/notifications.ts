import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "../supabase";

export const NOTIFICATION_TYPES = [
  "feedback",
  "auto_capture",
  "objective",
  "assessment",
  "team",
  "evidence",
  "business_case",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotifyUserInput = {
  userId: string;
  type: NotificationType;
  title: string;
  description: string;
  href?: string | null;
};

export type NotifyUserResult = { success: true } | { success: false; error?: string };

type RpcClient = {
  rpc: (
    fn: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

export const dispatchNotification = async (
  client: RpcClient,
  input: NotifyUserInput,
): Promise<NotifyUserResult> => {
  const { error } = await client.rpc("create_notification", {
    p_user_id: input.userId,
    p_type: input.type,
    p_title: input.title,
    p_description: input.description,
    p_href: input.href ?? null,
  });

  if (error) {
    console.error("[Notification Dispatch Error]:", error.message);
    return { success: false, error: error.message };
  }

  return { success: true };
};

/**
 * Best-effort cross-user notification via authenticated create_notification RPC.
 * Failures are logged and returned; callers should not block the primary action.
 */
export const notifyUser = async (input: NotifyUserInput): Promise<NotifyUserResult> => {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("[Notification Dispatch Error]: not authenticated");
    return { success: false, error: "Not authenticated" };
  }

  if (user.id === input.userId) {
    return { success: false, error: "Skipped self-notification" };
  }

  return dispatchNotification(supabase as unknown as RpcClient, input);
};

export const resolveDirectManagerId = async (engineerId: string): Promise<string | null> => {
  const { data, error } = await (supabase as unknown as SupabaseClient)
    .from("reporting_relationships")
    .select("manager_id")
    .eq("engineer_id", engineerId)
    .eq("relation_type", "direct_manager")
    .in("status", ["active", "in_handover"])
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[Notification] unable to resolve direct manager:", error.message);
    return null;
  }

  return (data as { manager_id: string } | null)?.manager_id ?? null;
};
