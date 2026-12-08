export const wizardSteps = [
  { key: "type", label: "Type", path: (id?: string) => (id ? `/events/${id}/edit/type` : "/events/new") },
  { key: "details", label: "Details", path: (id?: string) => `/events/${id}/edit/details` },
  { key: "date", label: "Date and place", path: (id?: string) => `/events/${id}/edit/date` },
  { key: "registration", label: "Registration", path: (id?: string) => `/events/${id}/edit/registration` },
  { key: "form", label: "Form", path: (id?: string) => `/events/${id}/edit/form` },
  { key: "tickets", label: "Tickets and check-in", path: (id?: string) => `/events/${id}/edit/tickets` },
  { key: "publish", label: "Publish", path: (id?: string) => `/events/${id}/edit/publish` },
] as const;

export type StepKey = (typeof wizardSteps)[number]["key"];

export const stepIndex = (key: StepKey) => wizardSteps.findIndex((s) => s.key === key);
