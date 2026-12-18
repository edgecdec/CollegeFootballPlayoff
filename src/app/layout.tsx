import type { Metadata } from "next";
import "@/app/globals.css";
import Providers from "@/components/common/Providers";

export const metadata: Metadata = {
  title: "CFP Bracket Picker",
  description: "Pick the 2026-27 College Football Playoff bracket and compete with friends",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
