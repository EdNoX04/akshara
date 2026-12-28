import type { Metadata } from "next";
import TextsView from "@/components/texts/TextsView";

export const metadata: Metadata = {
  title: "How the texts are chosen",
  description: "307 books on the list and 47 finished: the five questions every Hindu scripture passes before it goes into Akshara, and the edition each one was read against.",
  alternates: { canonical: "/texts" },
};

export default function Page() {
  return <TextsView />;
}
