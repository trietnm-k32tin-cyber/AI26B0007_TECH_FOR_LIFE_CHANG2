// src/utils/piiFilter.js
export function scrubPII(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';

  let cleaned = rawText;

  // 1. Che số điện thoại Việt Nam (0xxx..., +84...)
  cleaned = cleaned.replace(/(\+84|84|0)(3|5|7|8|9)[0-9\s.-]{8,11}/g, '[ĐÃ_ẨN_SĐT]');

  // 2. Che địa chỉ email
  cleaned = cleaned.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[ĐÃ_ẨN_EMAIL]');

  // 3. Che tên trường học (THPT ..., trường ...)
  cleaned = cleaned.replace(
    /\b(trường\s+(thpt|thcs|tiểu học|đại học|cao đẳng)?\s*[A-ZÀ-Ỹa-zà-ỹ0-9\s-]{2,35}|thpt\s+[A-ZÀ-Ỹa-zà-ỹ0-9\s-]{2,30})/gi,
    '[ĐÃ_ẨN_TRƯỜNG]'
  );

  // 4. Che tên lớp cụ thể (10A1, 11B2, 12C...)
  cleaned = cleaned.replace(/\b(lớp\s*)?(10|11|12)[a-zA-ZÀ-Ỹ]{1,3}\d{0,2}\b/gi, '[ĐÃ_ẨN_LỚP]');

  // 5. Che cụm tự giới thiệu tên ("em tên là ...", "mình là ...", "tên em là ...")
  cleaned = cleaned.replace(
    /(em\s+tên\s+là|tên\s+em\s+là|mình\s+tên\s+là|em\s+là|mình\s+là)\s+([A-ZÀ-Ỹ][a-zà-ỹ]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹ]+){0,3})/g,
    '$1 [ĐÃ_ẨN_TÊN]'
  );

  return cleaned;
}

export function scrubObjectPII(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = Array.isArray(obj) ? [] : {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') {
      copy[k] = scrubPII(v);
    } else if (typeof v === 'object' && v !== null) {
      copy[k] = scrubObjectPII(v);
    } else {
      copy[k] = v;
    }
  }
  return copy;
}