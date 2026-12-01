export const SITE_URL = "https://www.salmaouardi.com";
export const SITE_NAME = "Salma Ouardi";
export const SITE_TITLE = "Salma Ouardi — ML Engineer";
export const SITE_DESCRIPTION =
  "ML Engineer specializing in NLP & LLMs. Building production AI systems at the intersection of language and intelligence.";
export const AUTHOR = "Salma Ouardi";

/** Turn a site-relative path ("/blog/x/") into an absolute URL. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
