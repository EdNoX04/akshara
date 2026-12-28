import type { Metadata } from "next";
import StoryView from "@/components/story/StoryView";

export const metadata: Metadata = {
  title: "Our story",
  description: "How one line of scripture went from a voice to a palm leaf to a printed page to your phone, and what Akshara promises to do with it.",
  alternates: { canonical: "/story" },
};

export default function Page() {
  return <StoryView />;
}
