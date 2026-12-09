export const eventTimeZone = "Etc/GMT+6";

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

export function registrationPath(eventId: string) {
  return `/eventos/${eventId}/registro`;
}
