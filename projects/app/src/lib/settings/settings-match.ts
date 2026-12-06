/* The text matching of the settings search, shared by the registry filter and the row highlight. */

/** The lower-case words of a search query. */
export function searchWords(query: string): readonly string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/** The texts as one lower-case string to look for words in. */
export function searchText(texts: readonly (string | undefined)[]): string {
  return texts.join(' ').toLowerCase();
}
