export type ExportAttendee = {
  name: string;
  email: string;
  ticketTypeId: string;
  code: string;
  purchasedAt: string;
  status: "valid" | "used";
};

function csvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function attendeesCsv(attendees: ExportAttendee[], typeNames: ReadonlyMap<string, string>): string {
  const rows = [
    ["nombre", "email", "tipo de entrada", "código de ticket", "fecha de compra", "estado del ticket"],
    ...attendees.map(a => [a.name, a.email, typeNames.get(a.ticketTypeId) ?? "No disponible", a.code, a.purchasedAt, a.status === "valid" ? "Válido" : "Usado"]),
  ];
  return "\uFEFF" + rows.map(row => row.map(csvField).join(",")).join("\r\n") + "\r\n";
}

export function attendeesFilename(title: string, date: Date): string {
  const slug = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "evento";
  const day = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  return `asistentes-${slug}-${day}.csv`;
}
