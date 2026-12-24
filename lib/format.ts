const eventTimeZone = "Etc/GMT+6";

const eventDate = new Intl.DateTimeFormat("es-MX", {
  timeZone: eventTimeZone,
  dateStyle: "long",
  timeStyle: "short",
});

export function formatEventDate(startsAt: string) {
  return eventDate.format(new Date(startsAt));
}

function eventDay(date: Date) {
  return new Date(date.getTime() - 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function isRegistrationDay(startsAt: string, now = new Date()) {
  return eventDay(new Date(startsAt)) >= eventDay(now);
}

const shortEventDate = new Intl.DateTimeFormat("es-MX", {
  timeZone: eventTimeZone,
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatShortEventDate(startsAt: string) {
  const parts = shortEventDate.formatToParts(new Date(startsAt));
  return {
    day: parts.find(part => part.type === "day")?.value,
    month: parts.find(part => part.type === "month")?.value,
    year: parts.find(part => part.type === "year")?.value,
  };
}

export function formatLocalDateInput(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const numberFormat = new Intl.NumberFormat("es-MX");

export function formatNumber(value: number) {
  return numberFormat.format(value);
}

export const eventTimeZoneLabel = "UTC−06:00";

const calendarDate = new Intl.DateTimeFormat("es-MX", {
  timeZone: "UTC",
  dateStyle: "medium",
});

export function formatCalendarDate(date: string) {
  return calendarDate.format(new Date(`${date}T00:00:00Z`));
}
