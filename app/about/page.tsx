import { permanentRedirect } from "next/navigation";

/** Legacy multi-page About — content lives in the Finder under About Me. */
export default function AboutPage() {
  permanentRedirect("/");
}
