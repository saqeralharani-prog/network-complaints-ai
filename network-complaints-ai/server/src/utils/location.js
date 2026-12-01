/**
 * Location normalization (conservative): produces a grouping key while the original
 * text is kept untouched. Only merges spellings that are clearly the same:
 * Arabic-Indic digits → Latin digits, extra spaces, tatweel, alef/yaa/taa marbuta variants, case.
 * Different names (e.g. "معمل الحاسب 203" vs "معمل 203") are NOT merged.
 */
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function normalizeLocation(input) {
  if (input == null) return null;
  let s = String(input).trim();
  if (!s) return null;
  s = s.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
  s = s.replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
  s = s.replace(/\u0640/g, ''); // tatweel
  s = s.replace(/[\u064B-\u0652]/g, ''); // harakat
  s = s.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  s = s.replace(/[\s\u00A0]+/g, ' ').trim().toLowerCase();
  return s;
}
