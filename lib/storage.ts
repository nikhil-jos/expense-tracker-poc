"use client";

import { useCallback, useEffect, useState } from "react";
import type { Expense, ExpenseDraft } from "./types";
import { generateId } from "./utils";

const STORAGE_KEY = "expense-tracker:v1";

function readStorage(): Expense[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Expense[];
  } catch {
    return [];
  }
}

function writeStorage(expenses: Expense[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

export interface UseExpenses {
  expenses: Expense[];
  loaded: boolean;
  add: (draft: ExpenseDraft) => Expense;
  update: (id: string, draft: ExpenseDraft) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export function useExpenses(): UseExpenses {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setExpenses(readStorage());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    writeStorage(expenses);
  }, [expenses, loaded]);

  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) {
        setExpenses(readStorage());
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback((draft: ExpenseDraft): Expense => {
    const expense: Expense = {
      ...draft,
      id: generateId(),
      createdAt: Date.now(),
    };
    setExpenses((prev) => [expense, ...prev]);
    return expense;
  }, []);

  const update = useCallback((id: string, draft: ExpenseDraft) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...draft } : e))
    );
  }, []);

  const remove = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clear = useCallback(() => setExpenses([]), []);

  return { expenses, loaded, add, update, remove, clear };
}
