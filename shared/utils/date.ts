export function formatDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatHumanDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York"
  }).format(date);
}

export function parseOptionalDateArg(rawValue: string | undefined): Date {
  if (!rawValue) {
    return new Date();
  }

  return new Date(`${rawValue}T12:00:00Z`);
}
