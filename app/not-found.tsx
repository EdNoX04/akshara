import type { Metadata } from "next";
import Footer from "@/components/Footer";
import NotFoundView from "@/components/NotFoundView";

export const metadata: Metadata = {
  title: "Not found",
  description: "That page is not part of this site.",
};

export default function NotFound() {
  return (
    <>
      <NotFoundView />
      <Footer />
    </>
  );
}
