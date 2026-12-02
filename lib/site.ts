export const EMAIL = "kennard.mahib@gmail.com";
export const MAILTO = `mailto:${EMAIL}`;
export const LINKEDIN = "https://linkedin.com/in/kennardmahib";
export const CV_PATH = "https://drive.google.com/file/d/1fMgmD4GvrZ4NC-ddOPu26cWVl_d72qD4/view?usp=sharing";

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
