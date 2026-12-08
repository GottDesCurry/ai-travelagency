// Alternative airports within roughly 150 km by road, for the "also try" buttons after a
// flight search. A different airport is often cheaper. Each button starts one normal search
// (cached for 15 minutes); nothing is searched automatically, so no extra quota is used.
export interface NearbyAirport { code: string; name: string }

const NEARBY: Record<string, NearbyAirport[]> = {
  ZRH: [{ code: 'BSL', name: 'Basel' }],
  BSL: [{ code: 'ZRH', name: 'Zürich' }],
  BRN: [{ code: 'ZRH', name: 'Zürich' }, { code: 'BSL', name: 'Basel' }, { code: 'GVA', name: 'Genf' }],
  GVA: [{ code: 'LYS', name: 'Lyon' }],
  LUG: [{ code: 'MIL', name: 'Mailand (alle Flughäfen)' }],
  DUS: [{ code: 'CGN', name: 'Köln/Bonn' }],
  CGN: [{ code: 'DUS', name: 'Düsseldorf' }],
  VIE: [{ code: 'BTS', name: 'Bratislava' }],
  CPH: [{ code: 'MMX', name: 'Malmö' }],
  BCN: [{ code: 'GRO', name: 'Girona' }, { code: 'REU', name: 'Reus' }],
  AMS: [{ code: 'EIN', name: 'Eindhoven' }, { code: 'RTM', name: 'Rotterdam' }],
  BRU: [{ code: 'CRL', name: 'Charleroi' }],
  FLR: [{ code: 'BLQ', name: 'Bologna' }, { code: 'PSA', name: 'Pisa' }],
  BLQ: [{ code: 'FLR', name: 'Florenz' }],
  VCE: [{ code: 'TSF', name: 'Treviso' }],
  NCE: [{ code: 'GOA', name: 'Genua' }],
  EDI: [{ code: 'GLA', name: 'Glasgow' }],
  MAN: [{ code: 'LPL', name: 'Liverpool' }],
  DXB: [{ code: 'AUH', name: 'Abu Dhabi' }, { code: 'SHJ', name: 'Sharjah' }],
  AUH: [{ code: 'DXB', name: 'Dubai' }],
  MIA: [{ code: 'FLL', name: 'Fort Lauderdale' }],
  LAX: [{ code: 'BUR', name: 'Burbank' }, { code: 'LGB', name: 'Long Beach' }, { code: 'SNA', name: 'Orange County' }],
  SFO: [{ code: 'OAK', name: 'Oakland' }, { code: 'SJC', name: 'San José' }],
  BOS: [{ code: 'PVD', name: 'Providence' }],
  HKG: [{ code: 'SZX', name: 'Shenzhen' }, { code: 'MFM', name: 'Macau' }],
  OSL: [{ code: 'TRF', name: 'Sandefjord Torp' }],
}

export function nearbyAirports(code: string): NearbyAirport[] {
  return NEARBY[code] ?? []
}
