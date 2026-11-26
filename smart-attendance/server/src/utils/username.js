// Normalization used for duplicate prevention within a class.
export function normalizeUsername(name) {
  return String(name || '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function cleanDisplayName(name) {
  return String(name || '').normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 150);
}
