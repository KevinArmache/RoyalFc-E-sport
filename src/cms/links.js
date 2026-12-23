// Adresse https (ou http) valable. Écarte javascript:, data: et le reste.
export function isWebUrl(value) {
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// Page du site (« /football »), ancre (« #contact »), adresse web, e-mail ou téléphone.
export function isSafeLink(value) {
  if (/^#[\w-]+$/.test(value)) return true;
  // Ni « //site.com » ni « /\site.com », que le navigateur lit comme une adresse externe.
  if (/^\/(?![/\\])[^\s\\]*$/.test(value)) return true;
  return isWebUrl(value) || /^mailto:[^\s@]+@[^\s@]+$/.test(value) || /^tel:\+?[\d .-]+$/.test(value);
}
