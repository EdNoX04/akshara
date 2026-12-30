import type { Viewport } from "next";
import Shell from "@/components/Shell";

export const viewport: Viewport = { themeColor: "#5a2a1c", viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell locale="hi">{children}</Shell>;
}
