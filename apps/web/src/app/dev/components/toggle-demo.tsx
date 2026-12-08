"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui";

export function ToggleDemo() {
  const [reminders, setReminders] = useState(true);
  const [groups, setGroups] = useState(false);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Toggle label="Send reminders" description="24 hours before the event" checked={reminders} onChange={setReminders} />
      <Toggle label="Allow group tickets" description="Up to 20 people" checked={groups} onChange={setGroups} />
    </div>
  );
}
