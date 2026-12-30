import { meta } from "@/lib/meta";
import TextsView from "@/components/texts/TextsView";

export const metadata = meta("en", "/texts");

export default function Page() {
  return <TextsView />;
}
