import { useEffect, useRef, useState } from "react";
import type QrScanner from "qr-scanner";

export function Camera({ onRead }: { onRead: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"starting" | "ready" | "error">("starting");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let scanner: QrScanner | undefined;
    let active = true;

    async function start() {
      try {
        const { default: Reader } = await import("qr-scanner");
        if (!active || !video.current) return;
        scanner = new Reader(video.current, ({ data }) => {
          if (!active) return;
          active = false;
          scanner?.stop();
          onRead(data);
        }, { preferredCamera: "environment", returnDetailedScanResult: true });
        await scanner.start();
        if (active) setState("ready");
      } catch {
        scanner?.destroy();
        if (active) setState("error");
      }
    }

    void start();
    return () => {
      active = false;
      scanner?.destroy();
    };
  }, [attempt, onRead]);

  return (
    <div className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-sheet bg-stage text-stage-text">
      <video ref={video} muted playsInline aria-label="Cámara para leer entradas" className="absolute size-full object-cover" />
      {state === "ready" ? (
        <div aria-hidden="true" className="absolute inset-[16%] rounded-sheet border-4 border-paper [box-shadow:0_0_0_100vmax_color-mix(in_srgb,var(--color-stage)_50%,transparent)]" />
      ) : state === "starting" ? (
        <p role="status" className="relative font-semibold">Abriendo cámara…</p>
      ) : (
        <div className="relative grid justify-items-center gap-4 p-5">
          <p role="alert" className="font-semibold">
            {window.isSecureContext ? "Revisa el permiso de cámara o escribe el código." : "Abre esta página con HTTPS para usar la cámara."}
          </p>
          <button className="button button-admit" onClick={() => {
            setState("starting");
            setAttempt(value => value + 1);
          }}>Reintentar</button>
        </div>
      )}
    </div>
  );
}
