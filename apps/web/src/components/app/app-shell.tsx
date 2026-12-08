import type { ReactNode } from "react";
import type { SessionUser } from "@everyevent/shared";
import { Logo } from "@/components/layout/logo";
import { AccountMenu } from "./account-menu";
import { BottomNav, SideNav } from "./nav";
import { VerifyBanner } from "./verify-banner";

/**
 * The signed-in frame. Desktop: sidebar plus top bar. Phones: top bar plus a tab bar.
 * Left and right padding follows the site-wide 8% rule.
 */
export function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-60 shrink-0 flex-col gap-6 border-r border-line p-4 lg:flex">
        <div className="px-2 py-1">
          <Logo href="/dashboard" className="w-[154px] sm:w-[154px]" />
        </div>
        <SideNav role={user.organisation?.role ?? "viewer"} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 items-center justify-between gap-4 border-b border-line px-page py-2">
          <div className="flex min-w-0 items-center gap-4">
            <div className="lg:hidden">
              <Logo href="/dashboard" className="w-[120px] sm:w-[120px]" />
            </div>
            {user.organisation ? (
              <span className="hidden min-h-11 min-w-0 items-center truncate rounded-md border border-line bg-card px-3 text-button font-semibold sm:flex">
                {user.organisation.name}
              </span>
            ) : null}
          </div>
          <AccountMenu name={user.name} email={user.email} />
        </header>
        <main id="main" className="flex flex-1 flex-col gap-6 px-page py-6 lg:py-8">
          {user.emailVerified ? null : <VerifyBanner email={user.email} />}
          {children}
        </main>
        <BottomNav role={user.organisation?.role ?? "viewer"} />
      </div>
    </div>
  );
}

/** Title block at the top of every organiser screen. */
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">{title}</h1>
        {subtitle ? <p className="text-small text-ink-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
