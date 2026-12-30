import type { Metadata, Viewport } from "next";
import Footer from "@/components/Footer";
import NotFoundView from "@/components/NotFoundView";
import Shell from "@/components/Shell";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Not found · Akshara",
  description: "That page is not part of this site.",
};
export const viewport: Viewport = { themeColor: "#5a2a1c", viewportFit: "cover" };

/** Any address that is not a page. The three languages have a root layout each, so this one brings its own. */
export default function NotFound() {
  return (
    <Shell locale="en">
      <NotFoundView />
      <Footer />
    </Shell>
  );
}
