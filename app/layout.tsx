import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "GITZ.my | Electronics, IT & AV Malaysia",
  description:
    "Explore laptops, PC components, audio, projectors and technology solutions at GITZ.my Malaysia.",
  robots: { index: true, follow: true, "max-image-preview": "large" },
  icons: { icon: "/gitz-icon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-MY" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try { document.documentElement.dataset.theme=localStorage.getItem('gitz.theme')||'light' } catch {}",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
