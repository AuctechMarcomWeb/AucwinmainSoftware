// Normalizes phone numbers so Call / WhatsApp dial the correct international
// number. Fixes the "wrong number" problem where a stored number with a country
// code (e.g. "971-55-956 3034") was dialed without a leading "+".
export function cleanPhone(phone) {
  if (!phone) return "";
  const raw = String(phone).trim();
  const hadPlus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (hadPlus) return "+" + digits;
  if (digits.startsWith("00")) return "+" + digits.slice(2);
  if (digits.length >= 11) return "+" + digits;
  return digits;
}

export const telUri = (phone) => `tel:${cleanPhone(phone)}`;
export const smsUri = (phone) => `sms:${cleanPhone(phone)}`;
export const waDigits = (phone) => cleanPhone(phone).replace(/^\+/, "");
export const waUri = (phone) => `https://wa.me/${waDigits(phone)}`;
