/** Access to localStorage that cannot fail: browsers throw if storage is blocked or full. */
export function readItem(name: string): string | null {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

export function writeItem(name: string, value: string): void {
  try {
    localStorage.setItem(name, value);
  } catch {
    // What cannot be stored is asked again next time.
  }
}
