import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { json } from "node:stream/consumers";

async function removeOrganizer(admin, ownerId) {
  // Tickets and registrations restrict deletion of their parent rows.
  const { data: events } = await admin.from("events").select("id").eq("owner_id", ownerId).throwOnError();
  for (const event of events) {
    const { data: registrations } = await admin.from("registrations").select("id")
      .eq("event_id", event.id).throwOnError();
    for (const registration of registrations) {
      await admin.from("tickets").delete().eq("registration_id", registration.id).throwOnError();
    }
    await admin.from("registrations").delete().eq("event_id", event.id).throwOnError();
  }
  await admin.from("events").delete().eq("owner_id", ownerId).throwOnError();
  const { error } = await admin.auth.admin.deleteUser(ownerId);
  if (error) throw error;
}

export async function setupSupabase(t) {
  const status = execFileSync("npx", ["--no-install", "supabase", "status", "-o", "json"], {
    encoding: "utf8",
  });
  const { API_URL: url, PUBLISHABLE_KEY: publishableKey, SERVICE_ROLE_KEY: serviceKey } = JSON.parse(status);
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) || !publishableKey || !serviceKey) {
    throw new Error("Expected local Supabase with publishable and service role keys.");
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const organizer = { email: `e2e-${crypto.randomUUID()}@example.test`, password: crypto.randomUUID() };
  const { data, error } = await admin.auth.admin.createUser({ ...organizer, email_confirm: true });
  if (error) throw error;
  t.after(() => removeOrganizer(admin, data.user.id));
  return { url, publishableKey, organizer };
}

export async function startMailbox(t) {
  const inbox = [];
  const server = createServer(async (request, response) => {
    inbox.push(await json(request));
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify({ id: crypto.randomUUID() }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  return { inbox, mailboxUrl: `http://127.0.0.1:${server.address().port}/emails` };
}
