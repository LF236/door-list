import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Door List Sessions | Door List",
  description: "Door List Sessions, el 18 de diciembre de 2026 en Ciudad de México.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
