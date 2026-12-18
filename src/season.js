// Seasonal looks layered over the TV theme. Dates follow the player's local calendar.
// Nova godina: 15 December through 14 January, so it lasts until the Serbian (Orthodox) New Year.
// Preview or switch off with ?tema=novagodina / ?tema=off.

export function seasonOf(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  if ((m === 11 && day >= 15) || (m === 0 && day <= 14)) return 'ny';
  return null;
}

export function activeSeason(d = new Date()) {
  try {
    const t = (new URLSearchParams(location.search).get('tema') || '').toLowerCase();
    if (t === 'novagodina' || t === 'ny') return 'ny';
    if (t === 'off' || t === 'obicna') return null;
  } catch (e) { /* no location (tests) */ }
  return seasonOf(d);
}

/** The year being welcomed: next year in December, this year in January. */
export const newYearOf = (d = new Date()) => (d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());
