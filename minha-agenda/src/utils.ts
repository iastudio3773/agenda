import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CATEGORIES = [
  { id: 'work', name: 'Trabalho', color: 'bg-emerald-600' },
  { id: 'personal', name: 'Pessoal', color: 'bg-blue-500' },
  { id: 'important', name: 'Importante', color: 'bg-rose-500' },
  { id: 'other', name: 'Outro', color: 'bg-stone-400' },
] as const;

export type CategoryId = typeof CATEGORIES[number]['id'];

export interface AgendaEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // ISO string format (YYYY-MM-DD)
  startTime: string;
  categoryId: CategoryId;
  completed: boolean;
}

export const DAY_COLORS: Record<number, string> = {
  0: 'border-l-rose-400 bg-rose-50/30',    // Domingo
  1: 'border-l-emerald-400 bg-emerald-50/30', // Segunda
  2: 'border-l-blue-400 bg-blue-50/30',    // Terça
  3: 'border-l-amber-400 bg-amber-50/30',   // Quarta
  4: 'border-l-indigo-400 bg-indigo-50/30',  // Quinta
  5: 'border-l-teal-400 bg-teal-50/30',    // Sexta
  6: 'border-l-purple-400 bg-purple-50/30',  // Sábado
};
