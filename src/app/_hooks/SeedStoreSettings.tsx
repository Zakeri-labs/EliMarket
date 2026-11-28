"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StoreSettings } from "@/app/_types/database.types";

type Seed = { settings: StoreSettings; hasOffers: boolean };

const SeedContext = createContext<Seed | null>(null);

/**
 * Hands server-read values to the client so the first paint already matches them:
 * store settings (e.g. the image loading style) and whether any offer is live.
 */
export function SeedStoreSettings({
  settings,
  hasOffers,
  children,
}: Seed & { children: ReactNode }) {
  return <SeedContext.Provider value={{ settings, hasOffers }}>{children}</SeedContext.Provider>;
}

export function useSeededStoreSettings() {
  return useContext(SeedContext)?.settings ?? null;
}

/** Server-known "is any offer live"; null outside the storefront. */
export function useSeededHasOffers() {
  const seed = useContext(SeedContext);
  return seed ? seed.hasOffers : null;
}
