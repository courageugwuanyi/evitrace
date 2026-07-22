import type { InboxItem } from "@/lib/api/mappers";
import type { SettingsSection, Tab } from "@/features/home/shared/navigation";

export type GlobalSearchSection = "objectives" | "evidence" | "knowledge";

export type GlobalSearchResultItem = {
  id: string;
  title: string;
  description: string;
  section: GlobalSearchSection;
};

export type InboxViewItem = InboxItem & { isSample?: boolean };

export type InboxConfirmPayload = {
  title: string;
  description: string;
  category: string;
  subcategory: string;
};

export type HomeRouteAppProps = {
  activeTab: Tab;
  activeSettingsSection?: SettingsSection;
  openCaptureOnLoad?: boolean;
  routedEngineerId?: string | null;
  /**
   * When true, the marketing landing page is rendered during the initial auth
   * check so it is present in server-rendered HTML. Only set on the public
   * homepage ("/") route.
   */
  landingWhileLoading?: boolean;
  /**
   * Server-detected hint that the request already carries a session cookie. Used
   * to skip the landing during the initial auth check for returning signed-in
   * users, avoiding a landing-page flash on refresh.
   */
  initialHasSession?: boolean;
};
