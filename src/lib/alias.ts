const KEY = "memoir.display-name";

export function getDisplayAlias(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function setDisplayAlias(name: string): void {
  try {
    if (name.trim()) localStorage.setItem(KEY, name.trim());
    else localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable — alias is best-effort.
  }
}