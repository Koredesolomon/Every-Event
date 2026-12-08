import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function AppNotFound() {
  return (
    <StateScreen
      icon={<SearchX size={28} aria-hidden="true" />}
      title="We can't find that"
      actions={<ButtonLink href="/events">See your events</ButtonLink>}
    >
      It may have been removed, or the link is mistyped.
    </StateScreen>
  );
}
