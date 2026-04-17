import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Coach Tasks",
  description: "Task management for coaches and admins",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Nunito+Sans:wght@400;600&display=swap" rel="stylesheet" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      </head>
      <body><div className="app-shell">{children}</div></body>
    </html>
  );
}
