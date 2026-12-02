import { permanentRedirect } from "next/navigation";

/** Legacy case-study route — Povvy lives in the Finder under Software Projects. */
export default function PovvyPage() {
  permanentRedirect("/");
}
