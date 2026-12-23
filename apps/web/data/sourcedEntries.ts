/**
 * Entries with sources in `references.ts`. The start page only needs the number; the texts load with the page or the
 * analysis that shows them, so that new sources do not slow down the start. A test keeps both files in step.
 */
export const SOURCED_ENTRY_IDS: ReadonlySet<string> = new Set([
  't1', 't2', 't4', 't5', 't6', 't7', 't8', 't9', 't11', 't13',
  't16', 't17', 't18', 't20', 't21', 't24', 't26', 't29', 't30', 't37',
  't39', 't41', 't42', 't44', 't48', 't49', 't51', 't52', 't53', 't55',
  't60', 't64', 't67', 't68', 't69', 't70', 't71', 't74', 't76', 't77',
]);
