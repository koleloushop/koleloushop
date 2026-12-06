/** Etats, DC, territoires et adresses militaires, avec les prefixes ZIP (3 chiffres) autorises. */
export const US_STATES: Record<string, { name: string; zip: [number, number][] }> = {
  AL: { name: 'Alabama', zip: [[350, 369]] }, AK: { name: 'Alaska', zip: [[995, 999]] },
  AZ: { name: 'Arizona', zip: [[850, 865]] }, AR: { name: 'Arkansas', zip: [[716, 729], [755, 755]] },
  CA: { name: 'California', zip: [[900, 961]] }, CO: { name: 'Colorado', zip: [[800, 816]] },
  CT: { name: 'Connecticut', zip: [[60, 69]] }, DE: { name: 'Delaware', zip: [[197, 199]] },
  DC: { name: 'District of Columbia', zip: [[200, 205], [569, 569]] },
  FL: { name: 'Florida', zip: [[320, 349]] }, GA: { name: 'Georgia', zip: [[300, 319], [398, 399]] },
  HI: { name: 'Hawaii', zip: [[967, 968]] }, ID: { name: 'Idaho', zip: [[832, 838]] },
  IL: { name: 'Illinois', zip: [[600, 629]] }, IN: { name: 'Indiana', zip: [[460, 479]] },
  IA: { name: 'Iowa', zip: [[500, 528]] }, KS: { name: 'Kansas', zip: [[660, 679]] },
  KY: { name: 'Kentucky', zip: [[400, 427]] }, LA: { name: 'Louisiana', zip: [[700, 714]] },
  ME: { name: 'Maine', zip: [[39, 49]] }, MD: { name: 'Maryland', zip: [[206, 219]] },
  MA: { name: 'Massachusetts', zip: [[10, 27], [55, 55]] }, MI: { name: 'Michigan', zip: [[480, 499]] },
  MN: { name: 'Minnesota', zip: [[550, 567]] }, MS: { name: 'Mississippi', zip: [[386, 397]] },
  MO: { name: 'Missouri', zip: [[630, 658]] }, MT: { name: 'Montana', zip: [[590, 599]] },
  NE: { name: 'Nebraska', zip: [[680, 693]] }, NV: { name: 'Nevada', zip: [[889, 898]] },
  NH: { name: 'New Hampshire', zip: [[30, 38]] }, NJ: { name: 'New Jersey', zip: [[70, 89]] },
  NM: { name: 'New Mexico', zip: [[870, 884]] }, NY: { name: 'New York', zip: [[5, 5], [100, 149]] },
  NC: { name: 'North Carolina', zip: [[270, 289]] }, ND: { name: 'North Dakota', zip: [[580, 588]] },
  OH: { name: 'Ohio', zip: [[430, 459]] }, OK: { name: 'Oklahoma', zip: [[730, 749]] },
  OR: { name: 'Oregon', zip: [[970, 979]] }, PA: { name: 'Pennsylvania', zip: [[150, 196]] },
  RI: { name: 'Rhode Island', zip: [[28, 29]] }, SC: { name: 'South Carolina', zip: [[290, 299]] },
  SD: { name: 'South Dakota', zip: [[570, 577]] }, TN: { name: 'Tennessee', zip: [[370, 385]] },
  TX: { name: 'Texas', zip: [[733, 733], [750, 799], [885, 885]] }, UT: { name: 'Utah', zip: [[840, 847]] },
  VT: { name: 'Vermont', zip: [[50, 54], [56, 59]] }, VA: { name: 'Virginia', zip: [[201, 201], [220, 246]] },
  WA: { name: 'Washington', zip: [[980, 994]] }, WV: { name: 'West Virginia', zip: [[247, 268]] },
  WI: { name: 'Wisconsin', zip: [[530, 549]] }, WY: { name: 'Wyoming', zip: [[820, 831], [834, 834]] },
  PR: { name: 'Puerto Rico', zip: [[6, 7], [9, 9]] }, VI: { name: 'U.S. Virgin Islands', zip: [[8, 8]] },
  GU: { name: 'Guam', zip: [[969, 969]] }, AS: { name: 'American Samoa', zip: [[967, 967]] },
  MP: { name: 'Northern Mariana Islands', zip: [[969, 969]] },
  AA: { name: 'Armed Forces Americas', zip: [[340, 340]] },
  AE: { name: 'Armed Forces Europe', zip: [[90, 98]] }, AP: { name: 'Armed Forces Pacific', zip: [[962, 966]] },
};

export const ZIP_PATTERN = /^\d{5}(-\d{4})?$/;

export function zipMatchesState(zip: string, state: string): boolean {
  const entry = US_STATES[state];
  if (!entry || !ZIP_PATTERN.test(zip)) return false;
  const prefix = Number(zip.slice(0, 3));
  return entry.zip.some(([a, b]) => prefix >= a && prefix <= b);
}

export function addressProblems(a: { state: string; zip: string; country?: string; phone: string }): string[] {
  const problems: string[] = [];
  if ((a.country ?? 'US') === 'US') {
    if (!US_STATES[a.state]) problems.push('Etat inconnu');
    else if (!ZIP_PATTERN.test(a.zip)) problems.push('Code ZIP : 5 chiffres, ou 5+4');
    else if (!zipMatchesState(a.zip, a.state)) problems.push('Le code ZIP ne correspond pas a l\'Etat choisi');
    if (a.phone.replace(/\D/g, '').length < 10) problems.push('Telephone : 10 chiffres minimum');
  } else if (a.phone.replace(/\D/g, '').length < 6) problems.push('Telephone incomplet');
  return problems;
}
