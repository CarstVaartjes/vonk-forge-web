// How the pages write sizes and identity codes: one owner per format.

// Memory and disk sizes in GiB, as the catalog tables and the showcase show them.
// `decimals` fixes the digits after the point (the recipe page shows one); without it a size of
// 10 GiB or more is a whole number.
export function gibLabel(value: number | undefined, decimals?: number): string {
  if (value === undefined) return "Not declared";
  const gib = value / 1024 ** 3;
  return `${gib.toFixed(decimals ?? (gib >= 10 ? 0 : 1))} GiB`;
}

// A size in the largest binary unit that keeps it at 1 or more (a model variant's download and
// installed weights).
export function formatBytes(value?: number | null): string {
  if (!value) return "Not declared";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let amount = value;
  let unit = 0;
  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024;
    unit += 1;
  }
  return `${amount >= 10 || unit === 0 ? Math.round(amount) : amount.toFixed(1)} ${units[unit]}`;
}

// A version the library names (1.0, 2512) stays; a bare commit hash reads as
// its first eight characters, like the identity codes beside it.
export function versionLabel(value: string): string {
  return /^[0-9a-f]{32,64}$/i.test(value) ? `${value.slice(0, 8)}…` : value;
}

// A content digest or source revision reads as its first eight characters.
export function compactRevision(value: string): string {
  return /^[0-9a-f]{40,64}$/i.test(value) ? `${value.slice(0, 8)}…` : value;
}
