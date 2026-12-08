// Los tres primeros índices se guardaban en las preferencias de DC.
const SCHEMES = [
  { name: 'Break Open S.T.A.R. Labs Virus Bank', twists: 10, heroCount: { 2: 4 } },
  { name: 'The 12 Labors of All-Star Superman', twists: 11, hero: 'Superman',
    instructions: ['Coloca 1 Wound junto al Scheme como «Labor of Superman».'] },
  { name: 'Merge Earth with Bizarro World', twists: 8, villain: 'Legion of Doom', setAside: 'Bizarro',
    instructions: ['Deja a Bizarro fuera del mazo de villanos. Entra en la ciudad con el Twist 7.'] },
  { name: 'Lash City with Deadly Tornado', twists: 9,
    instructions: ['Coloca el Scheme encima de Sewers como «Tornado».'] },
  { name: 'Terrorize Citizens with Joker Venom', twists: 8, extraVillains: 1 },
  { name: 'Conquer Paradise Island of Themyscira', twists: 11, hero: 'Wonder Woman', heroCount: { 1: 4 },
    bystanderReserve: 'Prepara 30 Bystanders como «Amazon Warriors» antes de sacar los del mazo de villanos.' },
  { name: 'Corrupt the Leaders of Gotham City', twists: 11, villain: 'Gotham City Underworld' },
  { name: 'Weaponize Chemo Against the City', twists: 7 },
  { name: 'Kingdom Come', twists: 8, sideDeck: { name: 'Mankind Liberation Front', villains: 2, bystanders: 3 } }
];

// Gotham City Underworld y Rogues son los grupos elegibles en la caja base.
const ALWAYS_LEADS = {
  'Captain Cold': { villains: 'Rogues' },
  Circe: { henchmen: 'Bestiamorphs' },
  Deathstroke: { villains: 'Titans for Hire' },
  'Lex Luthor': { villains: 'Legion of Doom' },
  'The Joker': { villains: 'Gotham City Underworld' }
};

const DC_COUNTS = {
  1: { heroes: 3, villains: 1, henchmen: 1, bystanders: 1 },
  2: { heroes: 5, villains: 2, henchmen: 1, bystanders: 2 },
  3: { heroes: 5, villains: 3, henchmen: 1, bystanders: 8 },
  4: { heroes: 5, villains: 4, henchmen: 2, bystanders: 8 },
  5: { heroes: 6, villains: 5, henchmen: 2, bystanders: 16 }
};

const DC_GROUPS = { heroes: 'Héroes', villains: 'Villanos', henchmen: 'Esbirros' };

function dcCategory(total, available, schemeGroup, masterGroup) {
  const required = new Map();
  if (schemeGroup) required.set(schemeGroup, 'Scheme');
  if (masterGroup) {
    required.set(masterGroup, required.has(masterGroup) ? 'Mastermind y Scheme' : 'Mastermind');
  }
  return {
    required,
    random: available.filter(name => !required.has(name)),
    remaining: total - required.size
  };
}

function dcSetup(players, scheme, master, available) {
  const base = DC_COUNTS[players];
  const leads = players === 1 ? {} : ALWAYS_LEADS[master];
  const mainVillains = base.villains + (scheme.extraVillains ?? 0);
  const groups = {
    heroes: dcCategory(scheme.heroCount?.[players] ?? base.heroes, available.heroes, scheme.hero),
    villains: dcCategory(mainVillains + (scheme.sideDeck?.villains ?? 0), available.villains, scheme.villain, leads.villains),
    henchmen: dcCategory(base.henchmen, available.henchmen, null, leads.henchmen)
  };
  const missing = Object.entries(groups).flatMap(([key, { random, remaining }]) =>
    random.length < remaining ? [`${DC_GROUPS[key]} (${random.length}/${remaining} por sortear)`] : []
  );
  return { scheme, master, mainVillains, groups, missing, bystanders: base.bystanders };
}
