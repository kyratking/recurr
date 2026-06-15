"use client";
import { useState, useCallback } from "react";

const KEY = "recurr.baseCurrency";

function read(): string {
  if (typeof window === "undefined") return "USD";
  return localStorage.getItem(KEY) ?? "USD";
}

/** The user's display/base currency, persisted in localStorage. */
export function useBaseCurrency(): [string, (code: string) => void] {
  const [base, setBase] = useState<string>(read);
  const set = useCallback((code: string) => {
    localStorage.setItem(KEY, code);
    setBase(code);
  }, []);
  return [base, set];
}
