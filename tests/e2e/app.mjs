import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { createInterface } from "node:readline";

export async function startApp(t, { url, publishableKey }, mailboxUrl) {
  // Give Next its own build cache and exclude any developer .env files.
  const dir = await mkdtemp(".next-e2e-");
  let child;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) {
      child.kill();
      await once(child, "exit");
    }
    await rm(dir, { recursive: true, force: true });
  });
  for (const file of ["app", "components", "lib", "package.json", "tsconfig.json", "postcss.config.mjs", "next.config.ts"]) {
    await cp(file, `${dir}/${file}`, { recursive: true });
  }

  const next = resolve("node_modules/next/dist/bin/next");
  const env = {
    ...process.env,
    NODE_ENV: "production",
    NODE_OPTIONS: `--import=${new URL("./local-fetch.mjs", import.meta.url)}`,
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    E2E_MAILBOX_URL: mailboxUrl,
    RESEND_API_KEY: "test",
    RESEND_FROM_EMAIL: "entradas@example.test",
  };
  child = spawn(process.execPath, [next, "build", "--webpack"], { cwd: dir, env, stdio: "inherit" });
  const [code] = await once(child, "exit");
  if (code !== 0) throw new Error("Failed to build the isolated application");

  child = spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", "0"], {
    cwd: dir, env, stdio: ["ignore", "pipe", "inherit"],
  });

  for await (const line of createInterface({ input: child.stdout })) {
    const url = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (url) return url;
  }
  throw new Error("Next.js failed to start");
}
