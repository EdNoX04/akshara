import { meta } from "@/lib/meta";
import StoryView from "@/components/story/StoryView";

export const metadata = meta("en", "/story");

export default function Page() {
  return <StoryView />;
}
