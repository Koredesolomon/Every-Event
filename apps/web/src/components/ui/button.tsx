import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "danger" | "text";
// md 44px, lg 48px (forms, check-in), xl 52px (mobile footers, scan)
type Size = "md" | "lg" | "xl";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md border text-button font-semibold whitespace-nowrap no-underline transition-colors";

const variants: Record<Variant, string> = {
  primary: "border-teal bg-teal text-on-teal hover:border-teal-hover hover:bg-teal-hover hover:text-on-teal",
  secondary: "border-teal bg-transparent text-teal hover:bg-teal-soft",
  danger: "border-error bg-transparent text-error hover:bg-error-soft",
  text: "border-transparent bg-transparent text-teal hover:bg-teal-soft",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-5",
  lg: "min-h-12 px-5",
  xl: "min-h-[52px] px-5",
};

const disabledStyle =
  "cursor-not-allowed border-line bg-surface-200 text-ink-muted hover:border-line hover:bg-surface-200 hover:text-ink-muted";

type Shared = {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  icon?: ReactNode;
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth,
  disabled,
  className,
}: Shared & { disabled?: boolean; className?: string }) {
  return cn(base, variants[variant], sizes[size], fullWidth && "w-full", disabled && disabledStyle, className);
}

type ButtonProps = Shared &
  Omit<ComponentProps<"button">, "children"> & {
    loading?: boolean;
    children: ReactNode;
  };

/** One primary button per screen. The label says the action. */
export function Button({
  variant,
  size,
  fullWidth,
  icon,
  loading,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <button
      type={type}
      disabled={inactive}
      aria-busy={loading || undefined}
      className={buttonClasses({
        variant,
        size,
        fullWidth,
        disabled: disabled && !loading,
        className: cn(loading && "cursor-progress opacity-85", className),
      })}
      {...props}
    >
      {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

type ButtonLinkProps = Shared &
  Omit<ComponentProps<typeof Link>, "children"> & {
    children: ReactNode;
  };

/** A link that looks like a button. */
export function ButtonLink({ variant, size, fullWidth, icon, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={buttonClasses({ variant, size, fullWidth, className })} {...props}>
      {icon}
      {children}
    </Link>
  );
}
