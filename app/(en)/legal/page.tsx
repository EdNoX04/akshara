import { meta } from "@/lib/meta";
import LegalHome from "@/components/legal/LegalHome";

export const metadata = meta("en", "/legal");

export default function Page() {
  return <LegalHome />;
}
