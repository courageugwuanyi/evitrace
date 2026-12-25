import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast relative group-[.toaster]:bg-card group-[.toaster]:text-[var(--ev-navy)] group-[.toaster]:border-[var(--ev-border)] group-[.toaster]:rounded-md group-[.toaster]:shadow-sm group-[.toaster]:px-3 group-[.toaster]:py-2 group-[.toaster]:text-sm",
          description: "group-[.toast]:text-[var(--ev-slate)] group-[.toast]:text-xs",
          title: "group-[.toast]:font-semibold",
          success: "group-[.toaster]:border-l-4 group-[.toaster]:border-l-[var(--ev-green)]",
          error: "group-[.toaster]:border-l-4 group-[.toaster]:border-l-[var(--ev-red)]",
          warning: "group-[.toaster]:border-l-4 group-[.toaster]:border-l-[var(--ev-amber)]",
          info: "group-[.toaster]:border-l-4 group-[.toaster]:border-l-[var(--ev-accent)]",
          actionButton:
            "group-[.toast]:bg-[var(--ev-action)] group-[.toast]:text-[var(--ev-on-action)] group-[.toast]:h-7 group-[.toast]:text-xs",
          cancelButton:
            "group-[.toast]:bg-[var(--ev-muted)] group-[.toast]:text-[var(--ev-slate)] group-[.toast]:h-7 group-[.toast]:text-xs",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
