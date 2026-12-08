import { Logo } from "./logo";
import { NavLink } from "./nav-link";

/**
 * Marketing header. Phones show the logo and "Sign in"; Pricing moves to the footer there.
 */
export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-card focus:px-4 focus:py-3 focus:font-semibold"
      >
        Skip to content
      </a>
      <div className="flex items-center justify-between gap-x-6 gap-y-3 px-page py-3">
        <Logo priority />
        <nav aria-label="Main" className="flex items-center gap-1">
          <NavLink href="/pricing" className="hidden sm:flex">
            Pricing
          </NavLink>
          <NavLink href="/sign-in">Sign in</NavLink>
        </nav>
      </div>
    </header>
  );
}
