// Used by both the server and the website. 'Unknown' is saved but never printed on the card.
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

export const bloodGroupName = (value, lang) =>
  value === 'Unknown' ? (lang === 'mr' ? 'माहीत नाही' : "Don't know") : value;
