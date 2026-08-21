import React from "react";
import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "Franchise Ops Copilot",
  description: "A clear view of every location, risk, and next best action.",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang = "en">
            <body>
              <header style={{ height: 68, borderBottom: "1px solid var(--line)", background: "rgba(7,16,31,.72)", backdropFilter: "blur(18px)", position: "sticky", top: 0, zIndex: 20 }}>
                <div style={{ maxWidth: 1240, height: "100%", margin: "0 auto", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <Link href="/stores" style={{ display: "flex", alignItems: "center", gap: 11, fontWeight: 760, letterSpacing: "-.02em" }}>
                    <span style={{ width: 32, height: 32, borderRadius: 10, display: "grid", placeItems: "center", color: "#07101f", background: "linear-gradient(135deg,#99f6e4,#2dd4bf)", boxShadow: "0 0 28px rgba(45,212,191,.25)" }}>F</span>
                    Franchise Ops
                  </Link>
                  <span style={{ color: "var(--muted)", fontSize: 13 }}>Operations intelligence</span>
                </div>
              </header>
              {children}
            </body>
        </html>
    );
}

//this file is specifally because i would get an error saying the website is missing an html and body tag so i created this layout to have some simple html
//and some basic styling :)
