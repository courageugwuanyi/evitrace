import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { TraceStack } from "@/features/marketing/trace-art";
import { AppThemeScope, useResolvedTheme } from "@/lib/theme";

type AuthFrameProps = {
  title: string;
  intro?: React.ReactNode;
  /** Makes the logo a way back to the public home page. */
  onHome?: () => void;
  wide?: boolean;
  children: React.ReactNode;
};

/** Shared frame for sign-in, signup, team pilot, onboarding and password reset. */
export const AuthFrame = ({ title, intro, onHome, wide = false, children }: AuthFrameProps) => {
  const theme = useResolvedTheme();
  return (
    <div className="site" data-theme={theme}>
      <AppThemeScope />
      <div className="grid min-h-dvh lg:grid-cols-2">
        <div className="flex min-w-0 flex-col px-5 py-6 sm:px-10">
          <div>
            {onHome ? (
              <button type="button" onClick={onHome} aria-label="Back to Evitrace home">
                <BrandLogo size={30} />
              </button>
            ) : (
              <BrandLogo size={30} />
            )}
          </div>
          <main
            className={`mx-auto flex w-full flex-1 flex-col justify-center py-12 ${
              wide ? "max-w-[520px]" : "max-w-[400px]"
            }`}
          >
            <h1 className="site-display text-[2.25rem] sm:text-[2.75rem]">{title}</h1>
            {intro ? (
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--s-body)]">{intro}</p>
            ) : null}
            <div className="mt-8">{children}</div>
          </main>
          <div className="flex gap-5 text-[13px] text-[var(--s-mute)]">
            <Link to="/privacy" className="hover:text-[var(--s-ink)]">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[var(--s-ink)]">
              Terms
            </Link>
          </div>
        </div>
        <aside className="hidden flex-col justify-center border-l border-[var(--s-line)] bg-[var(--s-card)] px-12 py-10 lg:flex">
          <TraceStack />
          <p className="site-display mx-auto mt-6 max-w-[22ch] text-center text-2xl text-[var(--s-body)]">
            Save the work you already do.
          </p>
        </aside>
      </div>
    </div>
  );
};
