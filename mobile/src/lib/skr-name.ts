// `.skr` names (ARCHITECTURE.md §9). The app only checks the shape of what was typed; the backend normalises and
// resolves the name on mainnet.

/** True for one label followed by `.skr`, like `alice.skr` or ` Alice.SKR `. */
export function looksLikeSkrName(text: string): boolean {
  return /^[^\s./]+\.skr$/u.test(text.trim().toLowerCase())
}

/** The typed name as the backend expects it: trimmed and lowercase. */
export function cleanSkrName(text: string): string {
  return text.trim().toLowerCase()
}
