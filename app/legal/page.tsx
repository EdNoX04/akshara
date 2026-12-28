import type { Metadata } from "next";
import LegalHome from "@/components/legal/LegalHome";

export const metadata: Metadata = {
  title: "Legal",
  description: "Akshara's privacy policy, terms and licences, each in three plain sentences, with the full text behind them.",
  alternates: { canonical: "/legal" },
};

export default function Page() {
  return <LegalHome />;
}
