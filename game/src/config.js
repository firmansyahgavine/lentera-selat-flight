// Lentera Selat tuning: every number that shapes how the courier flies lives here.
export const CFG = {
  view: { w: 1280, h: 720, horizon: 318, focal: 640, far: 5200 },
  plane: {
    cruiseSpeed: 118, minSpeed: 52, maxSpeed: 196,
    throttleRate: 46, dragToCruise: 0.55,
    turnRate: 0.62, bankMax: 0.85, bankRate: 3.4,
    climbRate: 34, pitchMax: 0.5, pitchRate: 2.6,
    ceiling: 640, floor: 26, stallSpeed: 58,
  },
  sortie: {
    fuelStart: 100, fuelBurn: 0.62, fuelBurnBoost: 1.15,
    hullStart: 100, ringScore: 250, deliveryScore: 600, landingScore: 900,
    ringRadius: 46, deliveryRadius: 130, deliveryCeiling: 150,
  },
  world: {
    islandCount: 90, islandSpread: 26000, spireCount: 26,
    cloudCount: 46, villageCount: 14, seed: 20261220,
  },
  palette: {
    skyTop: '#2a1450', skyMid: '#7a2d63', skyLow: '#e86a4e', sunCore: '#ffd98a',
    seaFar: '#274b73', seaNear: '#173a5e', glint: '#ffb37a',
    islandDark: '#1d3a34', islandLit: '#3f7a5c', sand: '#e8b877',
    lantern: '#ffc46b', lanternHot: '#fff0c0', ring: '#ffd166',
    ink: '#fff6e8', panel: 'rgba(24,14,44,0.62)', panelEdge: 'rgba(255,196,107,0.55)',
  },
};

export const MISSIONS = [
  { id: 'rings', title: 'Thread the sky-rings', goal: 3,
    brief: 'Fly through 3 glowing rings to light the strait lane.' },
  { id: 'deliver', title: 'Deliver the lanterns', goal: 2,
    brief: 'Swoop low over 2 lit villages and press SPACE to drop a lantern.' },
  { id: 'land', title: 'Bring her home', goal: 1,
    brief: 'Land on the island runway: slow, low, and gentle.' },
];
