import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "DataNest — Academic Data Marketplace",
  description: "Buy, sell, and download research datasets for analysis. Nigeria's academic data marketplace powered by ResearchForm.",
  keywords: ["research data", "academic data", "Nigeria", "survey data", "dataset marketplace"],
  openGraph: {
    title: "DataNest — Academic Data Marketplace",
    description: "Buy, sell, and download research datasets. Powered by ResearchForm.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: "10px",
              fontFamily: "system-ui, sans-serif",
              fontSize: "14px",
            },
            success: { iconTheme: { primary: "#0F6E56", secondary: "#fff" } },
            error: { iconTheme: { primary: "#DC2626", secondary: "#fff" } },
          }}
        />
      </body>
    </html>
  );
}
