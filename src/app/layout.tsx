import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Schemata - Architecture Documentation Platform",
  description: "Personal architecture documentation platform integrating Notion with Excalidraw",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen w-full overflow-x-hidden">{children}</body>
    </html>
  );
}
