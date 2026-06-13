import type { Metadata } from "next";
import { AuthProvider } from "@/shared/hooks/useAuth";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "SmartGarden - Monitoring Intelligent",
  description: "Système de monitoring intelligent pour votre jardin",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="light">
      <body className="min-h-screen antialiased font-sans">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
