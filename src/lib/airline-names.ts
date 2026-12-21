/**
 * Display names for IATA airline codes. Aviasales cached prices only carry the
 * two-letter code (e.g. "U2"), which most travellers can't read. Only codes
 * with a well-known, unambiguous airline are listed; anything else stays the code.
 */
const AIRLINE_NAMES: Readonly<Record<string, string>> = {
  '2L': 'Helvetic Airways', A3: 'Aegean Airlines', AA: 'American Airlines', AC: 'Air Canada', AF: 'Air France',
  AT: 'Royal Air Maroc', AY: 'Finnair', AZ: 'ITA Airways', BA: 'British Airways', BT: 'airBaltic',
  CX: 'Cathay Pacific', DL: 'Delta', DS: 'easyJet', DY: 'Norwegian', EC: 'easyJet', EI: 'Aer Lingus',
  EK: 'Emirates', EN: 'Air Dolomiti', ET: 'Ethiopian Airlines', EW: 'Eurowings', EY: 'Etihad',
  FB: 'Bulgaria Air', FR: 'Ryanair', HV: 'Transavia', IB: 'Iberia', JL: 'Japan Airlines', JU: 'Air Serbia',
  KL: 'KLM', LG: 'Luxair', LH: 'Lufthansa', LO: 'LOT', LS: 'Jet2', LX: 'Swiss', LY: 'El Al', MS: 'EgyptAir',
  NH: 'ANA', OS: 'Austrian', OU: 'Croatia Airlines', PC: 'Pegasus', QR: 'Qatar Airways', RK: 'Ryanair',
  RO: 'Tarom', SK: 'SAS', SN: 'Brussels Airlines', SQ: 'Singapore Airlines', TK: 'Turkish Airlines',
  TO: 'Transavia', TP: 'TAP Air Portugal', U2: 'easyJet', UA: 'United', UX: 'Air Europa', V7: 'Volotea',
  VY: 'Vueling', W4: 'Wizz Air', W6: 'Wizz Air', W9: 'Wizz Air', WK: 'Edelweiss', X3: 'TUIfly', XQ: 'SunExpress',
}

/** Airline name for a two-letter IATA code; unknown codes are returned unchanged. */
export function airlineName(code: string): string {
  return AIRLINE_NAMES[code.trim().toUpperCase()] ?? code
}
