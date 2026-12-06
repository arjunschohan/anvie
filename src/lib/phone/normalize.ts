/**
 * Normalise an Indian phone number, as typed or printed, to E.164 (+91...).
 *
 * Handles: spaces, dashes, dots, brackets, leading 0, 91, +91, 0091, and
 * Bengaluru landlines written with the 080 STD code. Never guesses: anything
 * that is not clearly a valid number comes back with valid=false and the
 * original text kept, so a volunteer can fix it.
 */
export type PhoneKind = "mobile" | "landline";

export type NormalizedPhone =
  | { valid: true; e164: string; kind: PhoneKind; original: string }
  | { valid: false; e164: null; kind: null; original: string; reason: string };

const MOBILE = /^[6-9]\d{9}$/;
// Indian landline: STD code (2–4 digits, no leading 0) + subscriber number,
// 10 digits in total, and never starting with 6–9 (those are mobiles).
const LANDLINE = /^[1-5]\d{9}$/;

export function normalizeIndianPhone(input: string): NormalizedPhone {
  const original = input;
  const trimmed = input.trim();
  if (!trimmed) return invalid(original, "empty");
  // Notes such as "(as printed)" are split off by the importer before this.
  if (/[a-z]/i.test(trimmed)) return invalid(original, "contains letters");

  let digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);

  // "080 2222 3333" and "8022223333" are the same digits; only the way the STD
  // code is written apart ("080 ", "(080)", "0291-") tells us it is a
  // landline. Mobiles are written in 5+5 groups, so they don't match this.
  const stdCodeWrittenApart = /^\(?0[1-8]\d{1,3}\)?[\s.-]/.test(trimmed);
  if (digits.length === 10 && stdCodeWrittenApart && /^[1-8]/.test(digits)) {
    return { valid: true, e164: `+91${digits}`, kind: "landline", original };
  }
  if (MOBILE.test(digits)) return { valid: true, e164: `+91${digits}`, kind: "mobile", original };
  if (LANDLINE.test(digits)) return { valid: true, e164: `+91${digits}`, kind: "landline", original };

  if (digits.length === 8) return invalid(original, "8-digit landline without STD code");
  if (digits.length < 10) return invalid(original, "too few digits");
  if (digits.length > 10) return invalid(original, "too many digits");
  return invalid(original, "not a valid Indian number");
}

function invalid(original: string, reason: string): NormalizedPhone {
  return { valid: false, e164: null, kind: null, original, reason };
}
