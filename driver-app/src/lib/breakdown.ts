/** What can stop a ride, as the driver picks it. The API keeps it as the first words of the note. */
export const BREAKDOWN_REASONS = [
  'Flat tyre',
  'Engine trouble',
  'Road is flooded',
  'Accident',
  'Something else',
] as const;

export type BreakdownReason = (typeof BREAKDOWN_REASONS)[number];

/** The longest note the API takes. */
const MAX_NOTE = 200;

/** "Flat tyre: near the petrol pump", for the driver who comes. The API refuses < and >. */
export function breakdownNote(reason: BreakdownReason, detail: string): string {
  const words = detail.replace(/[<>]/g, '').trim();
  return (words ? `${reason}: ${words}` : reason).slice(0, MAX_NOTE);
}

/** "Nusrat", "Nusrat and Tanvir", "Nusrat, Tanvir and Rafi". */
export function namesWords(names: string[]): string {
  return names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}
