import { notificationContent } from "@/lib/api/notification-copy";
import { notifyUser } from "@/lib/api/notifications";
import { supabase } from "@/lib/supabase";

export const TEAM_SHARE_KINDS = ["resource", "idea", "review", "feedback"] as const;
export type TeamShareKind = (typeof TEAM_SHARE_KINDS)[number];

export const TEAM_SHARE_PAGE_SIZE = 8;

export type TeamSharedResource = {
  id: string;
  authorId: string;
  title: string;
  urlContext: string;
  body: string | null;
  kind: TeamShareKind;
  createdAt: string;
};

type TeamSharedResourceRow = {
  id: string;
  author_id: string;
  title: string;
  url_context: string | null;
  body: string | null;
  kind: string | null;
  created_at: string;
};

export const isTeamShareKind = (value: string): value is TeamShareKind =>
  (TEAM_SHARE_KINDS as readonly string[]).includes(value);

export const mapTeamSharedResourceRow = (row: TeamSharedResourceRow): TeamSharedResource => {
  const kindValue = row.kind ?? "";
  return {
    id: row.id,
    authorId: row.author_id,
    title: row.title,
    urlContext: row.url_context?.trim() ?? "",
    body: row.body,
    kind: isTeamShareKind(kindValue) ? kindValue : "resource",
    createdAt: row.created_at,
  };
};

export const teamShareKindLabel = (kind: TeamShareKind): string => {
  switch (kind) {
    case "resource":
      return "Resource";
    case "idea":
      return "Idea";
    case "review":
      return "Team review";
    case "feedback":
      return "Feedback";
    default:
      return "Update";
  }
};

export const listTeamSharedResources = async (args?: {
  limit?: number;
  offset?: number;
}): Promise<{ items: TeamSharedResource[]; hasMore: boolean }> => {
  const limit = Math.max(1, Math.min(args?.limit ?? TEAM_SHARE_PAGE_SIZE, 50));
  const offset = Math.max(0, args?.offset ?? 0);

  const { data, error } = await supabase
    .from("team_shared_resources")
    .select("id, author_id, title, url_context, body, kind, created_at")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit);

  if (error) throw error;

  const rows = ((data ?? []) as TeamSharedResourceRow[]).map(mapTeamSharedResourceRow);
  const hasMore = rows.length > limit;
  return {
    items: hasMore ? rows.slice(0, limit) : rows,
    hasMore,
  };
};

export const createTeamSharedResource = async (input: {
  title: string;
  kind: TeamShareKind;
  urlContext?: string;
  body?: string;
  reportEngineerIds?: string[];
}): Promise<TeamSharedResource> => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user?.id) throw new Error("No active manager session found.");

  const title = input.title.trim();
  if (!title) throw new Error("Title is required.");

  const { data, error } = await supabase
    .from("team_shared_resources")
    .insert({
      author_id: user.id,
      title,
      kind: input.kind,
      url_context: input.urlContext?.trim() || "",
      body: input.body?.trim() || null,
    })
    .select("id, author_id, title, url_context, body, kind, created_at")
    .single();

  if (error) throw error;

  const created = mapTeamSharedResourceRow(data as TeamSharedResourceRow);
  const content = notificationContent.teamUpdateShared(
    created.title,
    teamShareKindLabel(created.kind).toLowerCase(),
  );
  const recipients = Array.from(new Set((input.reportEngineerIds ?? []).filter(Boolean)));

  await Promise.all(
    recipients.map((engineerId) =>
      notifyUser({
        userId: engineerId,
        type: content.type,
        title: content.title,
        description: content.description,
        href: "/",
      }),
    ),
  );

  return created;
};

export const updateTeamSharedResource = async (input: {
  id: string;
  title: string;
  kind: TeamShareKind;
  urlContext?: string;
  body?: string;
}): Promise<TeamSharedResource> => {
  const title = input.title.trim();
  if (!title) throw new Error("Title is required.");

  const { data, error } = await supabase
    .from("team_shared_resources")
    .update({
      title,
      kind: input.kind,
      url_context: input.urlContext?.trim() || "",
      body: input.body?.trim() || null,
    })
    .eq("id", input.id)
    .select("id, author_id, title, url_context, body, kind, created_at")
    .single();

  if (error) throw error;
  return mapTeamSharedResourceRow(data as TeamSharedResourceRow);
};

export const deleteTeamSharedResource = async (id: string): Promise<void> => {
  const { error } = await supabase.from("team_shared_resources").delete().eq("id", id);
  if (error) throw error;
};
