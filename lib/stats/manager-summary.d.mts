import type { Season } from "../domain/types";
export function managerSummary(seasons: Season[], id: string): {
  activeYears: string;
  honors: string[];
  favorites: { name: string; years: number[] }[];
};
