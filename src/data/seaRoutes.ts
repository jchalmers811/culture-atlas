/**
 * Hand-made sea routes (layer 2 of the country graph).
 *
 * Rule of thumb: pair two countries when their coastlines face each other across
 * a short stretch of open water (roughly 500 km or less), plus a few longer
 * crossings that islands need to avoid being stuck. Pairs work both ways.
 *
 * Land borders (layer 1) are computed from the map data, so don't list them here.
 * Countries left with fewer than three unvisited options get topped up with the
 * nearest unvisited countries (layer 3), so this list doesn't need to be complete.
 * Codes are ISO 3166-1 alpha-2. Codes not on the map are ignored.
 */
export const SEA_ROUTES: [string, string][] = [
  // Oceania
  ['NZ', 'AU'], ['NZ', 'FJ'], ['NZ', 'TO'], ['NZ', 'NC'], ['NZ', 'CK'],
  ['AU', 'PG'], ['AU', 'ID'], ['AU', 'TL'], ['AU', 'NC'], ['AU', 'SB'],
  ['PG', 'SB'], ['PG', 'FM'], ['SB', 'VU'], ['SB', 'NR'], ['VU', 'NC'], ['VU', 'FJ'],
  ['FJ', 'TO'], ['FJ', 'WS'], ['FJ', 'WF'], ['TO', 'WS'], ['TO', 'NU'], ['WS', 'AS'],
  ['NU', 'WS'], ['CK', 'PF'], ['CK', 'WS'], ['FM', 'MH'], ['FM', 'PW'], ['FM', 'GU'],
  ['MH', 'KI'], ['KI', 'NR'], ['GU', 'MP'], ['PW', 'PH'],
  // East and South-East Asia
  ['ID', 'MY'], ['ID', 'SG'], ['MY', 'SG'], ['ID', 'PH'], ['MY', 'PH'], ['MY', 'TH'],
  ['PH', 'TW'], ['PH', 'VN'], ['TW', 'CN'], ['TW', 'JP'], ['JP', 'KR'], ['JP', 'CN'],
  ['JP', 'RU'], ['KR', 'CN'], ['HK', 'TW'],
  // South Asia and the Indian Ocean
  ['LK', 'IN'], ['MV', 'IN'], ['MV', 'LK'], ['MG', 'MZ'], ['MG', 'KM'], ['KM', 'MZ'],
  ['KM', 'TZ'], ['SC', 'MG'], ['SC', 'KE'], ['MU', 'MG'], ['MU', 'SC'],
  // Middle East
  ['BH', 'SA'], ['BH', 'QA'], ['QA', 'IR'], ['AE', 'IR'], ['OM', 'IR'], ['YE', 'DJ'],
  ['YE', 'ER'], ['YE', 'SO'], ['SA', 'EG'], ['SA', 'SD'], ['CY', 'TR'], ['CY', 'LB'],
  ['CY', 'SY'], ['CY', 'GR'], ['CY', 'IL'], ['CY', 'EG'],
  // Europe and the North Atlantic
  ['GB', 'FR'], ['GB', 'NL'], ['GB', 'BE'], ['GB', 'NO'], ['GB', 'FO'], ['GB', 'IM'],
  ['GB', 'JE'], ['GB', 'GG'], ['IE', 'FR'], ['IE', 'IM'], ['IS', 'FO'], ['IS', 'GL'],
  ['IS', 'NO'], ['IS', 'GB'], ['GL', 'CA'], ['DK', 'SE'], ['DK', 'NO'], ['SE', 'FI'],
  ['FI', 'EE'], ['SE', 'EE'], ['SE', 'LV'], ['SE', 'LT'], ['SE', 'DE'], ['SE', 'PL'],
  ['AX', 'SE'], ['AX', 'FI'], ['JE', 'FR'], ['GG', 'FR'], ['MT', 'IT'], ['MT', 'LY'],
  ['MT', 'TN'], ['IT', 'TN'], ['IT', 'AL'], ['IT', 'HR'], ['IT', 'GR'], ['ES', 'MA'],
  ['PT', 'MA'], ['ES', 'DZ'], ['FR', 'DZ'], ['GR', 'EG'], ['GR', 'LY'],
  // Africa (Atlantic side)
  ['CV', 'SN'], ['CV', 'MR'], ['CV', 'GM'], ['ST', 'GA'], ['ST', 'GQ'],
  // The Americas and the Caribbean
  ['US', 'CU'], ['US', 'BS'], ['US', 'RU'], ['US', 'BM'], ['CU', 'BS'], ['CU', 'JM'],
  ['CU', 'HT'], ['CU', 'MX'], ['CU', 'KY'], ['JM', 'HT'], ['JM', 'KY'], ['DO', 'PR'],
  ['PR', 'VI'], ['VI', 'VG'], ['VG', 'AI'], ['AI', 'MF'], ['MF', 'BL'], ['BL', 'KN'],
  ['KN', 'AG'], ['AG', 'MS'], ['AG', 'DM'], ['DM', 'LC'], ['LC', 'VC'], ['LC', 'BB'],
  ['VC', 'BB'], ['VC', 'GD'], ['GD', 'TT'], ['TT', 'VE'], ['CW', 'VE'], ['AW', 'VE'],
  ['CW', 'AW'], ['TC', 'BS'], ['TC', 'HT'], ['FK', 'AR'], ['FK', 'CL'], ['PM', 'CA'],
];
