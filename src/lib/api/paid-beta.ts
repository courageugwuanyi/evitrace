import { toast } from "sonner";
import { track } from "@/lib/analytics/track";
import type { RoleIntent } from "@/lib/analytics/events";
import { getSafeErrorMessage } from "@/lib/safe-error-message";
import { supabase } from "@/lib/supabase";

export type PaidBetaRequestInput = {
  email: string;
  roleIntent?: RoleIntent | null;
  startDate?: string | null;
  statedPriceAck: boolean;
  userId?: string | null;
};

/**
 * Fail-closed paid-beta interest: row first, then event, then success (D11).
 */
export async function submitPaidBetaRequest(input: PaidBetaRequestInput): Promise<boolean> {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    toast.error("Enter a valid email address.");
    return false;
  }
  if (!input.statedPriceAck) {
    toast.error("Confirm you understand the provisional $12/mo paid beta.");
    return false;
  }

  let userId = input.userId ?? null;
  if (!userId) {
    const { data } = await supabase.auth.getSession();
    userId = data.session?.user?.id ?? null;
  }

  if (!userId) {
    toast.error("Sign in first so we can use your verified account email.");
    return false;
  }

  const { data: authUser } = await supabase.auth.getUser();
  const verifiedEmail = authUser.user?.email?.trim().toLowerCase() ?? "";
  if (!verifiedEmail) {
    toast.error("Your account has no verified email yet.");
    return false;
  }

  const { error } = await supabase.from("paid_beta_requests").insert({
    user_id: userId,
    email: verifiedEmail,
    role_intent: input.roleIntent ?? null,
    start_date: input.startDate?.trim() || null,
    stated_price_ack: true,
    status: "confirmed",
  });

  if (error) {
    const duplicate = /duplicate|unique/i.test(error.message);
    toast.error(
      duplicate
        ? "You already requested paid beta with this account."
        : getSafeErrorMessage(error, "Couldn't submit. Try again."),
    );
    return false;
  }

  await track(
    "paid_beta_requested",
    {
      role_intent: input.roleIntent ?? null,
      start_date: input.startDate ?? null,
      stated_price_ack: true,
    },
    { userId },
  );

  toast.success("Paid beta interest received. We'll follow up by email.");
  return true;
}
