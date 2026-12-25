import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CaretDown, List, Moon, Plus, Sun, X } from "@phosphor-icons/react";
import { BrandLogo } from "@/components/brand-logo";
import { setThemePreference, THEME_SCRIPT, useResolvedTheme } from "@/lib/theme";

export type SiteActions = {
  onLogin: () => void;
  onGetStarted: () => void;
  onRequestPilot: () => void;
};

const ActionsContext = createContext<SiteActions | null>(null);

export const useSiteActions = (): SiteActions => {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error("useSiteActions must be used inside SiteShell");
  return actions;
};

type MenuLink = { label: string; detail: string; to: string; hash?: string };

const HOME_SEARCH = { tab: undefined, section: undefined, action: undefined };

const MENUS: Array<{ label: string; links: MenuLink[] }> = [
  {
    label: "Product",
    links: [
      {
        label: "How it works",
        detail: "From this week's work to your review",
        to: "/",
        hash: "how",
      },
      {
        label: "Try the walkthrough",
        detail: "Follow one win from start to finish",
        to: "/",
        hash: "try",
      },
      {
        label: "What you can save",
        detail: "Shipped work, incidents, mentoring",
        to: "/",
        hash: "save",
      },
      {
        label: "Desktop app",
        detail: "Coming soon for Mac, Windows and Linux",
        to: "/integrations",
        hash: "desktop",
      },
    ],
  },
  {
    label: "Who it's for",
    links: [
      { label: "Engineers", detail: "Keep proof for your next job level", to: "/", hash: "who" },
      { label: "Managers", detail: "Go into reviews with clear examples", to: "/for-managers" },
    ],
  },
];

const SiteLink = ({
  link,
  className,
  onClick,
  children,
}: {
  link: Pick<MenuLink, "to" | "hash">;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) =>
  link.to === "/" ? (
    <Link to="/" search={HOME_SEARCH} hash={link.hash} className={className} onClick={onClick}>
      {children}
    </Link>
  ) : (
    <Link to={link.to} hash={link.hash} className={className} onClick={onClick}>
      {children}
    </Link>
  );

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--s-ink)]";

export const SiteButton = ({
  children,
  onClick,
  variant = "primary",
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary";
  className?: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-5 text-sm font-medium transition-[opacity,background-color] ${focusRing} ${
      variant === "primary"
        ? "bg-[var(--s-ink)] text-[var(--s-bg)] hover:opacity-85"
        : "border border-[var(--s-line)] bg-[var(--s-raised)] text-[var(--s-ink)] hover:border-[var(--s-line-strong)]"
    } ${className}`}
  >
    {children}
  </button>
);

export const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-[var(--s-mute)]">{children}</p>
);

export const Accordion = ({ items }: { items: Array<{ title: string; body: string }> }) => {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-[var(--s-line)] border-b border-[var(--s-line)]">
      {items.map((item, index) => {
        const isOpen = open === index;
        const id = `${item.title.replace(/\W+/g, "-").toLowerCase()}-panel`;
        return (
          <div key={item.title}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : index)}
                className={`flex w-full items-center justify-between gap-4 py-5 text-left text-base font-medium ${focusRing}`}
              >
                {item.title}
                <Plus
                  size={18}
                  className={`shrink-0 text-[var(--s-mute)] transition-transform duration-200 motion-reduce:transition-none ${isOpen ? "rotate-45" : ""}`}
                />
              </button>
            </h3>
            <div
              id={id}
              className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="overflow-hidden" inert={!isOpen}>
                <p className="max-w-[60ch] pb-6 text-[15px] leading-relaxed text-[var(--s-body)]">
                  {item.body}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const NavMenu = ({ label, links }: { label: string; links: MenuLink[] }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors hover:text-[var(--s-ink)] ${open ? "text-[var(--s-ink)]" : "text-[var(--s-body)]"} ${focusRing}`}
      >
        {label}
        <CaretDown size={12} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-2 w-72 rounded-[14px] border border-[var(--s-line)] bg-[var(--s-card)] p-1.5 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.5)]">
          {links.map((link) => (
            <SiteLink
              key={link.label}
              link={link}
              onClick={() => setOpen(false)}
              className={`block rounded-[10px] px-3.5 py-3 transition-colors hover:bg-[var(--s-raised)] ${focusRing}`}
            >
              <span className="block text-sm font-medium">{link.label}</span>
              <span className="mt-0.5 block text-[13px] text-[var(--s-mute)]">{link.detail}</span>
            </SiteLink>
          ))}
        </div>
      )}
    </div>
  );
};

const plainNavClass = `flex h-10 items-center rounded-lg px-3 text-sm text-[var(--s-body)] transition-colors hover:text-[var(--s-ink)] aria-[current=page]:text-[var(--s-ink)] ${focusRing}`;

const Header = ({ theme, onToggleTheme }: { theme: string; onToggleTheme: () => void }) => {
  const { onLogin, onGetStarted } = useSiteActions();
  const [mobileOpen, setMobileOpen] = useState(false);
  const close = () => setMobileOpen(false);
  const themeLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--s-line)] bg-[var(--s-bg)]">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-5 sm:px-6">
        <Link to="/" search={HOME_SEARCH} aria-label="Evitrace home" className={focusRing}>
          <BrandLogo size={30} />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {MENUS.map((menu) => (
            <NavMenu key={menu.label} {...menu} />
          ))}
          <Link to="/integrations" className={plainNavClass} activeOptions={{ includeHash: true }}>
            Integrations
          </Link>
          <Link to="/pricing" className={plainNavClass}>
            Pricing
          </Link>
          <Link
            to="/"
            search={HOME_SEARCH}
            hash="questions"
            className={plainNavClass}
            activeOptions={{ includeHash: true }}
          >
            Questions
          </Link>
        </nav>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className={`flex h-10 w-10 items-center justify-center rounded-lg text-[var(--s-body)] hover:text-[var(--s-ink)] ${focusRing}`}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button type="button" onClick={onLogin} className={`${plainNavClass} max-lg:hidden`}>
            Log in
          </button>
          <SiteButton onClick={onGetStarted} className="!h-10 !px-4 max-sm:hidden">
            Start free
          </SiteButton>
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className={`flex h-11 w-11 items-center justify-center rounded-lg lg:hidden ${focusRing}`}
          >
            {mobileOpen ? <X size={20} /> : <List size={20} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[var(--s-line)] px-5 pb-6 pt-2 lg:hidden">
          {MENUS.map((menu) => (
            <div key={menu.label} className="border-b border-[var(--s-line)] py-3">
              <p className="text-[13px] text-[var(--s-mute)]">{menu.label}</p>
              {menu.links.map((link) => (
                <SiteLink
                  key={link.label}
                  link={link}
                  onClick={close}
                  className="block py-2.5 text-base"
                >
                  {link.label}
                </SiteLink>
              ))}
            </div>
          ))}
          <Link to="/integrations" onClick={close} className="block pt-4 text-base">
            Integrations
          </Link>
          <Link to="/pricing" onClick={close} className="block pt-4 text-base">
            Pricing
          </Link>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <SiteButton variant="secondary" onClick={onLogin}>
              Log in
            </SiteButton>
            <SiteButton onClick={onGetStarted}>Start free</SiteButton>
          </div>
        </div>
      )}
    </header>
  );
};

const footerLink = `w-fit text-sm text-[var(--s-body)] transition-colors hover:text-[var(--s-ink)] ${focusRing}`;

const Footer = () => {
  const { onLogin } = useSiteActions();
  return (
    <footer className="border-t border-[var(--s-line)]">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-14 sm:grid-cols-[1.6fr_1fr_1fr_1fr] sm:px-6">
        <div>
          <BrandLogo size={30} />
          <p className="mt-4 max-w-[30ch] text-sm leading-relaxed text-[var(--s-mute)]">
            A running record of your work, ready for your next review.
          </p>
        </div>
        {MENUS.map((menu) => (
          <div key={menu.label} className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">{menu.label}</h2>
            {menu.links.map((link) => (
              <SiteLink key={link.label} link={link} className={footerLink}>
                {link.label}
              </SiteLink>
            ))}
          </div>
        ))}
        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Evitrace</h2>
          <Link to="/integrations" className={footerLink}>
            Integrations
          </Link>
          <Link to="/pricing" className={footerLink}>
            Pricing
          </Link>
          <Link to="/privacy" className={footerLink}>
            Privacy
          </Link>
          <Link to="/terms" className={footerLink}>
            Terms
          </Link>
          <button type="button" onClick={onLogin} className={`${footerLink} text-left`}>
            Log in
          </button>
        </div>
      </div>
      <p className="mx-auto max-w-[1180px] px-5 pb-10 text-[13px] text-[var(--s-mute)] sm:px-6">
        © {new Date().getFullYear()} Evitrace
      </p>
    </footer>
  );
};

export const ClosingCta = ({ title, body }: { title: string; body: string }) => {
  const { onGetStarted } = useSiteActions();
  return (
    <section className="mx-auto max-w-[1180px] px-5 pb-24 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-8 rounded-[14px] bg-[var(--s-ink)] p-8 text-[var(--s-bg)] sm:p-14 md:flex-row md:items-end">
        <div>
          <h2 className="site-display max-w-[16ch] text-4xl sm:text-[3.25rem]">{title}</h2>
          <p className="mt-4 max-w-[46ch] text-base opacity-75">{body}</p>
        </div>
        <button
          type="button"
          onClick={onGetStarted}
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-[10px] bg-[var(--s-bg)] px-6 text-sm font-medium text-[var(--s-ink)] transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--s-bg)]"
        >
          Start free
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
};

/** Frame for every public page. Pages outside "/" send sign-in actions there through the hash. */
export const SiteShell = ({
  actions,
  children,
}: {
  actions?: SiteActions;
  children: React.ReactNode;
}) => {
  const navigate = useNavigate();
  const theme = useResolvedTheme();
  const toggleTheme = () => setThemePreference(theme === "dark" ? "light" : "dark");

  const value = useMemo<SiteActions>(() => {
    if (actions) return actions;
    const open = (hash: string) => () => void navigate({ to: "/", search: HOME_SEARCH, hash });
    return {
      onLogin: open("login"),
      onGetStarted: open("signup"),
      onRequestPilot: open("pilot"),
    };
  }, [actions, navigate]);

  return (
    <ActionsContext.Provider value={value}>
      <div className="site" data-theme={theme} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <Header theme={theme} onToggleTheme={toggleTheme} />
        <main id="top">{children}</main>
        <Footer />
      </div>
    </ActionsContext.Provider>
  );
};
