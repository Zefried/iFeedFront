export interface SurahMeta {
  number: number;
  name: string;
  verses: number;
}

export const SURAHS: SurahMeta[] = [
  { number: 1, name: "Al-Fatihah", verses: 7 },
  { number: 2, name: "Al-Baqarah", verses: 286 },
  { number: 3, name: "Ali 'Imran", verses: 200 },
  { number: 4, name: "An-Nisa", verses: 176 },
  { number: 5, name: "Al-Ma'idah", verses: 120 },
  { number: 18, name: "Al-Kahf", verses: 110 },
  { number: 36, name: "Ya-Sin", verses: 83 },
  { number: 55, name: "Ar-Rahman", verses: 78 },
  { number: 67, name: "Al-Mulk", verses: 30 },
  { number: 93, name: "Ad-Duhaa", verses: 11 },
  { number: 94, name: "Ash-Sharh", verses: 8 },
  { number: 103, name: "Al-'Asr", verses: 3 },
  { number: 112, name: "Al-Ikhlas", verses: 4 },
  { number: 113, name: "Al-Falaq", verses: 5 },
  { number: 114, name: "An-Nas", verses: 6 },
];
