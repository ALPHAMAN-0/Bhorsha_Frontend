/** What the Routes API says about the road route from pickup to drop-off. */
export interface RouteSummary {
  /** Road distance in km, two decimals, the same unit and rounding as distanceKm() in lib/geo. */
  distanceKm: number;
  /** Driving time in whole minutes, or null when Google gives none. */
  durationMin: number | null;
}
