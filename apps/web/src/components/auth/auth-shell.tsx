import Link from "next/link";
import { User } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/cn";
import { SocialBar } from "./social-bar";

type Mode = "sign-in" | "sign-up";

const tabs: { mode: Mode; href: string; label: string }[] = [
  { mode: "sign-in", href: "/sign-in", label: "Sign in" },
  { mode: "sign-up", href: "/sign-up", label: "Start free" },
];

/** Layered teal shapes behind the switcher. Purely decorative. */
function Shapes() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 420"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
    >
      <rect width="300" height="420" fill="#0f5c5c" />
      <polygon points="0,0 210,0 0,210" fill="#024444" />
      <polygon points="0,150 150,0 300,0 300,60 60,300 0,300" fill="#c7f6f5" opacity="0.14" />
      <polygon points="0,250 250,0 300,0 300,40 40,300 0,300" fill="#c7db5a" opacity="0.22" />
      <polygon points="0,330 330,0 300,420 0,420" fill="#024444" opacity="0.55" />
      <polygon points="0,420 0,300 120,420" fill="#c7f6f5" opacity="0.2" />
    </svg>
  );
}

/** Curved notch where the active tab joins the white form side. */
const notch =
  "before:absolute before:right-0 before:-top-4 before:size-4 before:[background:radial-gradient(circle_at_0_0,transparent_16px,var(--ee-card)_16.5px)] " +
  "after:absolute after:right-0 after:-bottom-4 after:size-4 after:[background:radial-gradient(circle_at_0_100%,transparent_16px,var(--ee-card)_16.5px)]";

function Switcher({ active }: { active: Mode }) {
  return (
    <>
      {/* From md: stacked on the shapes, the active one opens into the form. */}
      <nav aria-label="Account" className="relative z-10 hidden flex-col gap-8 py-10 pl-8 md:flex">
        {tabs.map((t) => (
          <Link
            key={t.mode}
            href={t.href}
            aria-current={t.mode === active ? "page" : undefined}
            className={cn(
              "relative flex min-h-14 items-center rounded-l-full pl-8 font-semibold uppercase tracking-wide no-underline",
              t.mode === active ? cn("bg-card text-teal hover:text-teal", notch) : "text-on-teal hover:text-lime",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {/* Phones: a plain two-way switch above the form. */}
      <nav aria-label="Account" className="grid grid-cols-2 border-b border-line md:hidden">
        {tabs.map((t) => (
          <Link
            key={t.mode}
            href={t.href}
            aria-current={t.mode === active ? "page" : undefined}
            className={cn(
              "flex min-h-12 items-center justify-center border-b-2 font-semibold no-underline",
              t.mode === active ? "border-teal text-teal" : "border-transparent text-ink-muted",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}

type AuthShellProps = {
  active: Mode;
  title: string;
  subtitle: string;
  below?: ReactNode;
  children: ReactNode;
};

/** A centred card: shapes and switcher on the left, the form on the right, social sign-in along the bottom. */
export function AuthShell({ active, title, subtitle, below, children }: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col gap-6 bg-surface-200 px-page py-8">
      <div className="self-start">
        <Logo priority />
      </div>
      <main id="main" className="m-auto flex w-full flex-col gap-6">
        <div className="grid w-full overflow-hidden rounded-lg bg-card md:grid-cols-[2fr_3fr]">
          <div className="relative md:flex md:items-center">
            <div className="absolute inset-0 hidden md:block">
              <Shapes />
            </div>
            <div className="relative w-full">
              <Switcher active={active} />
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex flex-col items-center gap-6 px-6 py-10 md:px-10 lg:px-[12%]">
              <div className="flex flex-col items-center gap-3 text-center">
                <span
                  aria-hidden="true"
                  className="flex size-20 items-center justify-center rounded-full bg-gradient-to-b from-teal to-teal-hover text-on-teal shadow-[0_8px_16px_rgba(15,92,92,0.3)]"
                >
                  <User size={40} strokeWidth={1.5} />
                </span>
                <h1 className="text-h1 text-teal">{title}</h1>
                <p className="text-small text-ink-muted">{subtitle}</p>
              </div>
              <div className="w-full">{children}</div>
            </div>
            <SocialBar mode={active} />
          </div>
        </div>
        {below}
      </main>
    </div>
  );
}
