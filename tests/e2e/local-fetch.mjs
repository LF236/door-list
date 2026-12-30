// Loaded only in the isolated Next.js process. Capture the real outgoing
// message, including its attachment, before any network call to Resend.
const localFetch = globalThis.fetch;
globalThis.fetch = (input, options) => {
  const url = new URL(input.url ?? input);
  if (url.href === "https://api.resend.com/emails") {
    return localFetch(process.env.E2E_MAILBOX_URL, options);
  }
  if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") {
    throw new Error(`Unexpected external request to ${url.hostname}`);
  }
  return localFetch(input, options);
};
