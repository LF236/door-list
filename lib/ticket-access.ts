const ticketAccessToken = /^[0-9a-f]{64}$/;

export function isTicketAccessToken(value: unknown): value is string {
  return typeof value === "string" && ticketAccessToken.test(value);
}

export function ticketPath(token: string) {
  return `/entradas/${token}`;
}
