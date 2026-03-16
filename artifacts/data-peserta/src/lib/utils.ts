import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { useState, useEffect } from "react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── WITA (UTC+8) Utilities ─────────────────────────────────────────────────

const WITA_TZ = "Asia/Makassar"; // UTC+8

/** Returns current WITA Date object */
export function getWitaDate(): Date {
  return new Date(new Date().toLocaleString("en-US", { timeZone: WITA_TZ }));
}

/** Returns current WITA time as HH:MM:SS */
export function getWitaTimeString(): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WITA_TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

/** Hook: live WITA clock that ticks every second */
export function useWitaClock(): string {
  const [time, setTime] = useState(getWitaTimeString);
  useEffect(() => {
    const id = setInterval(() => setTime(getWitaTimeString()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

// ─── Hijri Calendar Utilities ────────────────────────────────────────────────

export const HIJRI_MONTH_ID_MAP: Record<number, string> = {
  1: "Muharram",
  2: "Safar",
  3: "Rabi'ul Awwal",
  4: "Rabi'ul Akhir",
  5: "Jumadil Awwal",
  6: "Jumadil Akhir",
  7: "Rajab",
  8: "Sya'ban",
  9: "Ramadhan",
  10: "Syawal",
  11: "Dzulqa'dah",
  12: "Dzulhijjah",
};

interface HijriParts {
  year: number;
  month: number;
  day: number;
}

/**
 * Perkiraan jam Maghrib WITA.
 * Hari Hijriyah dimulai saat Maghrib, bukan tengah malam.
 * Jam 18:00 WITA dipakai sebagai batas Maghrib (pendekatan umum untuk wilayah WITA).
 */
const MAGHRIB_HOUR_WITA = 18;

/**
 * Parse Hijri date dari Date object menggunakan timezone WITA.
 * Jika jam WITA >= 18:00 (sudah Maghrib), maka hari Hijriyah sudah berganti
 * ke hari berikutnya, sehingga kita gunakan tanggal Gregorian +1.
 */
export function getHijriParts(date?: Date): HijriParts {
  let d = date ?? new Date();

  // Jika tidak ada date eksplisit (artinya "sekarang"), cek apakah sudah Maghrib
  if (!date) {
    const witaHour = parseInt(
      new Intl.DateTimeFormat("en-US", {
        timeZone: WITA_TZ,
        hour: "2-digit",
        hour12: false,
      }).format(d),
      10
    );
    if (witaHour >= MAGHRIB_HOUR_WITA) {
      // Sudah Maghrib → hari Hijriyah berikutnya → pakai Gregorian +1
      d = new Date(d);
      d.setDate(d.getDate() + 1);
    }
  }

  const parts = new Intl.DateTimeFormat("en-u-ca-islamic", {
    timeZone: WITA_TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(d);

  let year = 0, month = 0, day = 0;
  for (const p of parts) {
    if (p.type === "year") year = parseInt(p.value);
    if (p.type === "month") month = parseInt(p.value);
    if (p.type === "day") day = parseInt(p.value);
  }
  return { year, month, day };
}

/** Returns current Hijri date string for DB key e.g. "1447-09-27" */
export function getHijriDateString(date?: Date): string {
  const { year, month, day } = getHijriParts(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Returns "27 Ramadhan 1447" from "1447-09-27" */
export function formatHijriDate(hijriStr: string): string {
  const [y, m, d] = hijriStr.split("-").map(Number);
  const monthName = HIJRI_MONTH_ID_MAP[m] ?? `Bulan ${m}`;
  return `${d} ${monthName} ${y} H`;
}

/** Advance/decrease Hijri date string by N days */
export function addDaysToHijriString(hijriStr: string, days: number): string {
  // Convert to Gregorian, add days, re-convert
  // We'll do this by finding a Gregorian date that matches the Hijri date
  // Simple approach: use current Gregorian + offset
  const currentHijri = getHijriDateString();
  
  if (hijriStr === currentHijri) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return getHijriDateString(d);
  }

  // For arbitrary hijri strings, find the gregorian equivalent
  const gregorianEquiv = hijriToApproxGregorian(hijriStr);
  gregorianEquiv.setDate(gregorianEquiv.getDate() + days);
  return getHijriDateString(gregorianEquiv);
}

/** Approximate Gregorian date for a given Hijri string (good enough for navigation) */
function hijriToApproxGregorian(hijriStr: string): Date {
  // Search nearby dates for a match
  const target = hijriStr;
  const base = new Date();
  for (let offset = -400; offset <= 400; offset++) {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    if (getHijriDateString(d) === target) return d;
  }
  return base;
}

// ─── Legacy helpers ──────────────────────────────────────────────────────────

export function getCurrentDateString() {
  return getHijriDateString();
}

export function formatDate(dateString: string): string {
  if (!dateString) return "-";
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: WITA_TZ,
    }).format(date);
  } catch {
    return dateString;
  }
}

/** Format ISO timestamp to WITA time HH:MM:SS */
export function formatWitaTime(isoString: string | null | undefined): string {
  if (!isoString) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: WITA_TZ,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date(isoString));
  } catch {
    return "-";
  }
}
