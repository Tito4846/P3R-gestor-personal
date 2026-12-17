// Fechas locales, escritas como "AAAA-MM-DD" (así se comparan y ordenan como texto)

export const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };

/** Cuántos días hay de una fecha a otra. */
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86_400_000);

/** 0 = lunes … 6 = domingo */
export const weekday = (s: string) => (parse(s).getDay() + 6) % 7;
