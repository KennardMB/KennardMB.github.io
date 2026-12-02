import { permanentRedirect } from "next/navigation";

/** Legacy case-study route — Robbin lives in the Finder under Game Projects. */
export default function RobbinPage() {
  permanentRedirect("/");
}
