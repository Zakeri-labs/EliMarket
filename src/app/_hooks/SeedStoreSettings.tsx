"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StoreSettings } from "@/app/_types/database.types";

const SeedContext = createContext<StoreSettings | null>(null);

/**
 * Hands the server-read settings to useStoreSettings as initialData, so the
 * first paint already uses admin choices (e.g. the image loading style)
 * instead of the fallback defaults.
 */
export function SeedStoreSettings({ settings, children }: { settings: StoreSettings; children: ReactNode }) {
  return <SeedContext.Provider value={settings}>{children}</SeedContext.Provider>;
}

export function useSeededStoreSettings() {
  return useContext(SeedContext);
}
