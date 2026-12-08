import type {LoanVisitRecord, SamityEntry} from '../types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function getCurrentMonthKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getRecordMonthKey(record: LoanVisitRecord): string {
  if (record.date && /^\d{4}-\d{2}/.test(record.date)) {
    return record.date.slice(0, 7);
  }
  const d = new Date(record.createdAt);
  if (!Number.isNaN(d.getTime())) {
    return getCurrentMonthKey(d);
  }
  return getCurrentMonthKey();
}

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return toBnDigits(isoDate);
  return toBnDigits(`${match[3]}-${match[2]}-${match[1]}`);
}

export function getMonthLabelBn(monthKey: string): string {
  const months = [
    'জানুয়ারি',
    'ফেব্রুয়ারি',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
  ];
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = toBnDigits(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const monthName = months[monthIdx] || parts[1];
  return `${monthName} ${year}`;
}

export function isDateInRange(dateStr: string, fromDate: string, toDate: string): boolean {
  const effectiveDate = dateStr ? dateStr.slice(0, 10) : '';
  if (!fromDate && !toDate) return true;
  if (!effectiveDate) return false;
  if (fromDate && effectiveDate < fromDate) return false;
  if (toDate && effectiveDate > toDate) return false;
  return true;
}

export function normalizeToSlashDate(val: string): string {
  if (!val) return '';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(val.trim());
  if (isoMatch) {
    return `${toBnDigits(isoMatch[3])}/${toBnDigits(isoMatch[2])}/${toBnDigits(isoMatch[1])}`;
  }
  return toBnDigits(val);
}

export function formatSlashDateInput(raw: string, prevValue = ''): string {
  const bnRaw = toBnDigits(raw);
  const digits = bnRaw.replace(/[^০-৯]/g, '').slice(0, 8);
  const isAdding = raw.length > prevValue.length;

  if (isAdding) {
    if (digits.length === 2 && bnRaw.endsWith('/')) {
      return `${digits}/`;
    }
    if (digits.length === 4 && bnRaw.endsWith('/')) {
      return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/`;
    }
  }

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

const BN_TO_EN_MAP: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function toEnDigits(input: string | number): string {
  return String(input).replace(/[০-৯]/g, (d) => BN_TO_EN_MAP[d] ?? d);
}

export function formatBranchCodeForSerial(branchCode: string): string {
  const normalized = toEnDigits(branchCode || '').trim().replace(/\s+/g, '');
  if (!normalized) return '0000';
  if (/^\d+$/.test(normalized)) {
    return normalized.padStart(4, '0');
  }
  return normalized.toUpperCase();
}

export function extractYearMonthTwoDigits(dateStr?: string): {yy: string; mm: string} {
  const enDate = toEnDigits(dateStr || '').trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(enDate);
  if (isoMatch) {
    return {
      yy: isoMatch[1].slice(-2),
      mm: isoMatch[2],
    };
  }
  const slashMatch = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(enDate);
  if (slashMatch) {
    return {
      yy: slashMatch[3].slice(-2),
      mm: slashMatch[2],
    };
  }
  const now = new Date();
  return {
    yy: String(now.getFullYear()).slice(-2),
    mm: String(now.getMonth() + 1).padStart(2, '0'),
  };
}

export function getVisitSerialPrefix(branchCode: string, dateStr?: string): string {
  const codePart = formatBranchCodeForSerial(branchCode);
  const {yy, mm} = extractYearMonthTwoDigits(dateStr);
  return `${codePart}${yy}${mm}`;
}

export function getNextVisitSerialNo(
  branchCode: string,
  dateStr: string | undefined,
  existingVisits: LoanVisitRecord[],
  ignoreVisitId?: string
): string {
  const prefix = getVisitSerialPrefix(branchCode, dateStr);
  let maxSeq = 0;

  for (const v of existingVisits) {
    if (ignoreVisitId && v.id === ignoreVisitId) continue;
    const rawSerial = toEnDigits(v.serialNo || '').trim();
    if (!rawSerial || !rawSerial.startsWith(prefix)) continue;
    const suffix = rawSerial.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const n = Number.parseInt(suffix, 10);
      if (Number.isFinite(n) && n > maxSeq) {
        maxSeq = n;
      }
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export function ensureVisitsHaveSerialNos(
  visits: LoanVisitRecord[],
  branchCode: string
): {visits: LoanVisitRecord[]; changed: boolean} {
  if (!visits.length) return {visits, changed: false};
  const missingExists = visits.some((v) => !(v.serialNo || '').trim());
  if (!missingExists) return {visits, changed: false};

  // Assign chronologically oldest -> newest so serial numbers ascend in creation order
  const chronological = [...visits].sort((a, b) => {
    const da = new Date(a.createdAt || a.date || 0).getTime();
    const db = new Date(b.createdAt || b.date || 0).getTime();
    return da - db;
  });

  const assignedMap = new Map<string, string>();
  const working: LoanVisitRecord[] = [];

  for (const v of chronological) {
    const existing = toEnDigits(v.serialNo || '').trim();
    if (existing) {
      assignedMap.set(v.id, existing);
      working.push(v);
    } else {
      const nextSerial = getNextVisitSerialNo(branchCode, v.date || v.createdAt, working, v.id);
      assignedMap.set(v.id, nextSerial);
      working.push({...v, serialNo: nextSerial});
    }
  }

  return {
    visits: visits.map((v) => (v.serialNo?.trim() ? v : {...v, serialNo: assignedMap.get(v.id)})),
    changed: true,
  };
}

export function sortSamitiesByCode(samities: SamityEntry[]): SamityEntry[] {
  return [...samities].sort((a, b) => {
    const codeA = toEnDigits(a.code || '').trim();
    const codeB = toEnDigits(b.code || '').trim();
    if (!codeA && codeB) return 1;
    if (codeA && !codeB) return -1;
    if (codeA !== codeB) {
      const cmp = codeA.localeCompare(codeB, undefined, {numeric: true, sensitivity: 'base'});
      if (cmp !== 0) return cmp;
    }
    return (a.name || '').localeCompare(b.name || '', 'bn');
  });
}

