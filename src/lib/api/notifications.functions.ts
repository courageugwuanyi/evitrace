import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import {
  dispatchNotification,
  NOTIFICATION_TYPES,
  type NotifyUserInput,
  type NotifyUserResult,
} from "./notifications";

const notificationPayloadSchema = z.object({
  token: z.string().min(1),
  userId: z.string().uuid(),
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string().min(1),
  description: z.string().min(1),
  href: z.string().max(500).nullable().optional(),
});

const createTokenScopedSupabaseClient = (token: string) => {
  const url = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!url) throw new Error("Missing VITE_SUPABASE_URL");
  if (!anonKey) throw new Error("Missing VITE_SUPABASE_ANON_KEY");

  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};

/**
 * Authenticated server-side notification dispatch.
 * Prefer `notifyUser` from `./notifications` for browser call sites.
 */
export const sendNotification = createServerFn({ method: "POST" })
  .validator(notificationPayloadSchema)
  .handler(async ({ data }): Promise<NotifyUserResult> => {
    const supabase = createTokenScopedSupabaseClient(data.token);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(data.token);

    if (error || !user) {
      return { success: false, error: "Unauthorized" };
    }

    if (user.id === data.userId) {
      return { success: false, error: "Skipped self-notification" };
    }

    const payload: NotifyUserInput = {
      userId: data.userId,
      type: data.type,
      title: data.title,
      description: data.description,
      href: data.href,
    };

    return dispatchNotification(supabase, payload);
  });
