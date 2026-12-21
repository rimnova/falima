// Verified against ganjoor/ganjoor-data snapshot f912d73a1acbf646a8638fffe21c9bbc75806102: Hafez's ghazal category contains
// entries sh1 through sh495, with IDs 2130 through 2624 in this catalogue snapshot.
export const hafezIndex = Object.freeze(Array.from({ length: 495 }, (_, index) => {
  const number = index + 1;
  return Object.freeze({
    id: String(2129 + number),
    number,
    slug: `sh${number}`,
    title: `غزل شمارهٔ ${number.toLocaleString('fa-IR')}`, 
    fullUrl: `/hafez/ghazal/sh${number}`
  });
}));
export const hafezIndexSource = 'https://github.com/ganjoor/ganjoor-data/blob/f912d73a1acbf646a8638fffe21c9bbc75806102/poets/hafez/ghazal/_cat.json';
