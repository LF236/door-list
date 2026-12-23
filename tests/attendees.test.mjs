import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attendeesCsv, attendeesFilename } from '../lib/export/attendees.ts';
import { readActiveAttendees } from '../app/dashboard/eventos/[eventId]/attendee-data.ts';

test('CSV preserves UTF-8, quotes, commas and newlines, including empty exports', () => {
  const csv = attendeesCsv([{ name: 'Ana "La Jefa" Pérez, Jr.\nSegunda línea', email: 'ana@example.com', ticketTypeId: 'a', code: '123', purchasedAt: '2026-12-23', status: 'valid' }], new Map([['a', 'General']]));
  assert.match(csv, /^\uFEFFnombre,email,tipo de entrada,código de ticket,fecha de compra,estado del ticket\r\n/);
  assert.ok(csv.includes('"Ana ""La Jefa"" Pérez, Jr.\nSegunda línea"'));
  assert.equal(attendeesCsv([], new Map()), '\uFEFFnombre,email,tipo de entrada,código de ticket,fecha de compra,estado del ticket\r\n');
  assert.equal(attendeesFilename('Fiesta de Año Nuevo', new Date(2026, 11, 23)), 'asistentes-fiesta-de-ano-nuevo-2026-12-23.csv');
});

test('query requests active tickets and retrieves every page', async () => {
  const requests = [];
  const client = { from(table) {
    assert.equal(table, 'registrations');
    const query = {
      select(value) { assert.match(value, /tickets!inner/); return this; },
      eq(field, value) { assert.equal(field, 'event_id'); assert.equal(value, 'event'); return this; },
      in(field, values) { assert.equal(field, 'tickets.status'); assert.deepEqual(values, ['valid', 'used']); return this; },
      order() { return this; },
      range(start, end) {
        requests.push([start, end]);
        const length = start === 0 ? 500 : 1;
        return Promise.resolve({ data: Array.from({ length }, (_, i) => ({ name: `A${i}`, email: 'a', ticket_type_id: 't', created_at: 'date', tickets: { code: 'code', status: 'valid' } })), error: null });
      },
    };
    return query;
  } };
  const rows = await readActiveAttendees(client, 'event');
  assert.equal(rows.length, 501);
  assert.deepEqual(requests, [[0, 499], [500, 999]]);
});

test('active status filter excludes revoked tickets and the empty response stays empty', async () => {
  const records = [
    { name: 'Válida', email: 'a', ticket_type_id: 't', created_at: 'date', tickets: { code: '1', status: 'valid' } },
    { name: 'Usada', email: 'b', ticket_type_id: 't', created_at: 'date', tickets: { code: '2', status: 'used' } },
    { name: 'Revocada', email: 'c', ticket_type_id: 't', created_at: 'date', tickets: { code: '3', status: 'revoked' } },
  ];
  function client(visible) {
    let statuses;
    return { from() { return {
      select() { return this; }, eq() { return this; },
      in(_field, values) { statuses = values; return this; }, order() { return this; },
      range() { return Promise.resolve({ data: visible.filter(row => statuses.includes(row.tickets.status)), error: null }); },
    }; } };
  }
  assert.deepEqual((await readActiveAttendees(client(records), 'event')).map(row => row.name), ['Válida', 'Usada']);
  assert.deepEqual(await readActiveAttendees(client([]), 'event'), []);
});
