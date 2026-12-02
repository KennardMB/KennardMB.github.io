import { permanentRedirect } from "next/navigation";

/** Legacy case-study route — Cara lives in the Finder under Software Projects. */
export default function CaraPage() {
  permanentRedirect("/");
}
