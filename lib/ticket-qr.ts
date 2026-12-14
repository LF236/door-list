import qrcode from "qrcode-generator";

export function ticketQr(code: string) {
  const qr = qrcode(0, "M");
  qr.addData(code);
  qr.make();
  const cellSize = 6;
  const quietZone = 4 * cellSize;
  return {
    dataUrl: qr.createDataURL(cellSize, quietZone),
    size: qr.getModuleCount() * cellSize + quietZone * 2,
  };
}
