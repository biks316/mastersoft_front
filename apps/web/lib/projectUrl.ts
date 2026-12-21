// The project id lives in the URL (?project=...), so a page reload reopens the same project.

export const PROJECT_PARAM = "project";

/** The project id in a query string, or null when there is none. */
export function projectIdFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get(PROJECT_PARAM);
  return id && /^[\w-]{1,100}$/.test(id) ? id : null;
}

/** The address with the project id set, keeping any other query values. */
export function hrefWithProject(href: string, id: string): string {
  const url = new URL(href);
  url.searchParams.set(PROJECT_PARAM, id);
  return url.toString();
}
