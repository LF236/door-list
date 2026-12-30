import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";
import { startApp } from "./app.mjs";
import { setupSupabase, startMailbox } from "./services.mjs";

async function publishEvent(page, organizer) {
  await page.goto("/dashboard");
  await page.getByLabel("Correo electrónico").fill(organizer.email);
  await page.getByLabel("Contraseña").fill(organizer.password);
  await page.getByRole("button", { name: "Entrar" }).click();

  await page.getByRole("button", { name: "Nuevo evento" }).click();
  await page.getByLabel("Nombre").fill("Encuentro de prueba");
  await page.getByLabel("Lugar").fill("Foro Norte");
  const tomorrow = new Date(Date.now() + 86400000);
  await page.getByLabel("Fecha y hora").fill(tomorrow.toISOString().slice(0, 16));
  await page.getByRole("button", { name: "Guardar evento" }).click();

  await page.getByText("Detalles y tipos de entrada").click();
  await page.getByRole("button", { name: "Agregar tipo" }).click();
  await page.getByRole("textbox", { name: "Nombre", exact: true }).fill("General");
  await page.getByLabel("Aforo", { exact: true }).fill("10");
  await page.getByRole("button", { name: "Guardar tipo" }).click();
  await page.getByText("General", { exact: true }).waitFor();
  await page.getByText("Acciones", { exact: true }).click();
  await page.getByRole("button", { name: "Editar evento Encuentro de prueba" }).click();
  await page.getByRole("dialog").getByLabel("Estado").selectOption("publicado");
  await page.getByRole("button", { name: "Guardar evento" }).click();

  const link = page.getByRole("link", { name: "Abrir registro público" });
  await link.waitFor();
  return link.getAttribute("href");
}

async function register(page, path) {
  await page.goto(path);
  await page.getByLabel("Tipo de entrada").selectOption({ index: 1 });
  await page.getByLabel("Nombre").fill("Ana Cruz");
  await page.getByLabel("Correo electrónico").fill("ana@example.test");
  await page.getByRole("button", { name: "Registrarme" }).click();
}

// Feed the GIF to the actual camera reader. Do not inject the decoded code.
async function presentQr(page, image) {
  await page.addInitScript(src => {
    navigator.mediaDevices.getUserMedia = async () => {
      const qr = new Image();
      qr.src = src;
      await qr.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 640;
      const ctx = canvas.getContext("2d");
      function draw() {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 640, 640);
        ctx.drawImage(qr, 160, 160, 320, 320);
        requestAnimationFrame(draw);
      }
      draw();
      return canvas.captureStream(15);
    };
  }, image);
  await page.goto("/scan");
}

test("publicar, registrarse, recibir el QR y registrar solo un acceso", { timeout: 120000 }, async t => {
  const supabase = await setupSupabase(t);
  const { mailboxUrl, inbox } = await startMailbox(t);
  const baseURL = await startApp(t, supabase, mailboxUrl);
  const browser = await chromium.launch({ headless: false, slowMo: 300 });
  t.after(() => browser.close());

  const owner = await browser.newPage({ baseURL });
  const guest = await browser.newPage({ baseURL });
  const path = await publishEvent(owner, supabase.organizer);
  await register(guest, path);
  await guest.getByText("Registro confirmado").waitFor();
  await guest.getByText("Enviamos el QR al correo que ingresaste.").waitFor();

  assert.equal(inbox.length, 1);
  const [mail] = inbox;
  assert.deepEqual(mail.to, ["ana@example.test"]);
  assert.match(mail.subject, /Encuentro de prueba/);
  const [qr] = mail.attachments;
  assert.ok(mail.html.includes(`src="cid:${qr.content_id}"`));
  const image = `data:${qr.content_type};base64,${qr.content}`;

  await guest.getByRole("link", { name: "Ver mi entrada" }).click();
  await guest.waitForURL("**/entradas/*");
  await guest.getByText(/Estado de la entrada\s*Válida/).waitFor();
  assert.equal(await guest.getByAltText("Código QR de la entrada").getAttribute("src"), image);
  assert.ok(mail.text.includes(await guest.locator("code").innerText()));

  await presentQr(owner, image);
  await owner.getByText("Acceso registrado", { exact: true }).waitFor();
  await owner.getByText("Ana Cruz").waitFor();
  await owner.getByRole("button", { name: "Escanear siguiente" }).click();
  await owner.getByText("Ya se registró el acceso").waitFor();
  await guest.reload();
  await guest.getByText(/Estado de la entrada\s*Usada/).waitFor();

  await t.test("el mismo correo no recibe otra entrada al repetir el registro", async () => {
    await register(guest, path);
    await guest.getByText("Este correo ya está registrado para el evento.").waitFor();
    assert.equal(inbox.length, 1);
  });
});
