export const EMAIL = "kennard.mahib@gmail.com";
export const MAILTO = `mailto:${EMAIL}`;
export const LINKEDIN = "https://linkedin.com/in/kennardmahib";
export const CV_PATH = "/kennard-mahib-cv.pdf";

export const PAGE_TITLES: Record<string, string> = {
  "/": "Kean",
  "/about": "About",
  "/work/cara": "Cara",
  "/work/robbin": "Robbin",
  "/work/povvy": "Povvy",
};

export function titleForPath(pathname: string) {
  return PAGE_TITLES[pathname] ?? "Kean";
}
