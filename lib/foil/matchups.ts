export interface FoilMatchup {
  slug: string;
  foilA: string;
  foilB: string;
  category: string;
  angle: string;
}

export const FOIL_MATCHUPS: FoilMatchup[] = [
  {
    slug: 'armstrong-ha-880-vs-code-850s',
    foilA: 'armstrong-ha-880',
    foilB: 'code-850s',
    category: 'High-Aspect All-Rounder',
    angle: 'Two benchmark 9.5+ AR surf, wing, and downwind wings compared on takeoff, pump glide, and breach recovery.',
  },
  {
    slug: 'f-one-sk8-850-vs-afs-silk-v2-850',
    foilA: 'f-one-sk8-850',
    foilB: 'afs-silk-v2-850',
    category: 'Wave & Surf Carve',
    angle: 'Side-by-side look at two elite 850 cm² carving foils built for pocket turns in surf and wing waves.',
  },
  {
    slug: 'armstrong-ma-1000-vs-axis-spitfire-900',
    foilA: 'armstrong-ma-1000',
    foilB: 'axis-spitfire-900',
    category: 'Mid-Aspect Daily Driver',
    angle: 'Comparing two forgiving, breach-tolerant mid-aspect wings for wing, prone surf, and wake sessions.',
  },
  {
    slug: 'axis-png-v2-1300-vs-sabfoil-leviathan-1350',
    foilA: 'axis-png-v2-1300',
    foilB: 'sabfoil-leviathan-1350',
    category: 'Pump & Dock Start',
    angle: 'Flagship flat-water dock-start and light-wind endurance pumping machines compared on span, stall speed, and mast stiffness.',
  },
  {
    slug: 'code-960r-vs-armstrong-uha-1100',
    foilA: 'code-960r',
    foilB: 'armstrong-uha-1100',
    category: 'Downwind & Parawing',
    angle: 'Ultra-high-aspect open-ocean bump linkers compared on aspect ratio, top speed, and low-end paddle-up lift.',
  },
  {
    slug: 'f-one-seven-seas-1200-vs-duotone-glide-2-0-sls-1100',
    foilA: 'f-one-seven-seas-1200',
    foilB: 'duotone-glide-2-0-sls-1100',
    category: 'Wing Freeride & Glide',
    angle: 'Accessible 1,100-1,200 cm² wing-foil glide specialists compared for intermediate-to-advanced riders.',
  },
  {
    slug: 'lift-150-surf-v2-vs-slingshot-one-lock-ease-1250',
    foilA: 'lift-150-surf-v2',
    foilB: 'slingshot-one-lock-ease-1250',
    category: 'Wake & Boat Foil',
    angle: 'Dedicated wake-foil carvers compared on stall speed, breach recovery, and tool-free vs bolt-on rigging.',
  },
  {
    slug: 'duotone-aero-carve-2-0-dlab-850-vs-armstrong-ma-800',
    foilA: 'duotone-aero-carve-2-0-dlab-850',
    foilB: 'armstrong-ma-800',
    category: 'Kite Foil & Freestyle',
    angle: 'Fast, compact ~800-850 cm² foils compared for kite foiling, high-wind winging, and freestyle pop.',
  },
  {
    slug: 'kt-atlas-960-vs-afs-enduro-r-1100',
    foilA: 'kt-atlas-960',
    foilB: 'afs-enduro-r-1100',
    category: 'Modern High-Aspect Glide',
    angle: 'Two next-generation 10.8-11.0 AR wings built to blend downwind efficiency with lively rail-to-rail carving.',
  },
  {
    slug: 'north-sonar-sf-930-vs-kt-nomad-980',
    foilA: 'north-sonar-sf-930',
    foilB: 'kt-nomad-980',
    category: 'Surf & Swell All-Rounder',
    angle: 'Low-stall-speed ~950 cm² surf and wing wave wings compared on turning feel and pump efficiency.',
  },
  {
    slug: 'armstrong-cf-1200-v2-vs-duotone-free-sls-1500',
    foilA: 'armstrong-cf-1200-v2',
    foilB: 'duotone-free-sls-1500',
    category: 'Beginner Progression',
    angle: 'Forgiving first-foil front wings compared on pitch stability, takeoff speed, and growth runway.',
  },
  {
    slug: 'f-one-eagle-990-vs-cabrinha-fusion-h-series-mkii-1050',
    foilA: 'f-one-eagle-990',
    foilB: 'cabrinha-fusion-h-series-mkii-1050',
    category: 'Fast High-Aspect Wing',
    angle: '9.5 AR wing and kite-foil cruisers compared on speed envelope, mast stiffness, and complete kit price.',
  },
  {
    slug: 'unifoil-progression-140-vs-armstrong-ha-880',
    foilA: 'unifoil-progression-140',
    foilB: 'armstrong-ha-880',
    category: 'Prone Surf & Wing Swell',
    angle: 'Two ~900 cm² 9.8 AR surf-and-swell icons compared on carving agility, wave-linking pump glide, and mast ecosystem.',
  },
  {
    slug: 'gong-fluid-h-v3-l-vs-f-one-sk8-850',
    foilA: 'gong-fluid-h-v3-l',
    foilB: 'f-one-sk8-850',
    category: 'Value vs Boutique Wave Carve',
    angle: 'Direct-to-consumer Gong Fluid H V3 L stacked against the benchmark F-One SK8 850 on carve feel, stall speed, and kit price.',
  },
  {
    slug: 'omen-operator-850-vs-code-850s',
    foilA: 'omen-operator-850',
    foilB: 'code-850s',
    category: 'High-Modulus 850 cm² Showdown',
    angle: 'Two elite 850 cm² carbon wave and swell wings compared on aspect ratio, top speed, breach recovery, and ecosystem depth.',
  },
];
