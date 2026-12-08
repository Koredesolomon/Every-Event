import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function NotFound() {
  return (
    <StateScreen full icon={<SearchX size={28} aria-hidden="true" />} title="We can't find that page"
      actions={<ButtonLink href="/">Go to the home page</ButtonLink>}
    >
      The link may be old or mistyped. If someone sent you a ticket link, ask them to send it again.
    </StateScreen>
  );
}
