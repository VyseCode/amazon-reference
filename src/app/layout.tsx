import type { Metadata } from "next";
import "./globals.css";
import { Header, Footer } from "@/components/Header";
import { ToastProvider } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Amazora — fictional demo store",
  description: "Independent reference implementation inspired by Amazon. Fictional data, simulated payments.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <Header />
          <main className="mx-auto w-full max-w-[1500px] px-2 py-3 sm:px-3">{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
