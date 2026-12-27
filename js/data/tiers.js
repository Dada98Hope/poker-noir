// Cash and tournament stakes (unchanged from v1).
export const CASH_TIERS = [
  { id: 'micro', name: 'Micro Cash',  sb: 5,   bb: 10,  min: 200,  max: 2000 },
  { id: 'low',   name: 'Club Cash',   sb: 10,  bb: 20,  min: 400,  max: 4000 },
  { id: 'mid',   name: 'High Stakes', sb: 25,  bb: 50,  min: 1000, max: 10000 },
  { id: 'vip',   name: 'Noir VIP',    sb: 100, bb: 200, min: 4000, max: 40000 }
];

export const TOURNEY_TIERS = [
  {
    id: 'micro', name: 'Micro SNG', buyin: 100, stack: 100,
    levels: [[1,2],[2,4],[3,6],[5,10],[8,16],[12,24],[20,40],[30,60],[50,100]]
  },
  {
    id: 'cls', name: 'Classic Cup', buyin: 500, stack: 500,
    levels: [[5,10],[10,20],[15,30],[25,50],[40,80],[60,120],[100,200],[150,300]]
  },
  {
    id: 'high', name: 'High Roller', buyin: 2000, stack: 2000,
    levels: [[20,40],[40,80],[60,120],[100,200],[150,300],[250,500],[400,800],[600,1200]]
  },
  {
    id: 'champ', name: 'Noir Championship', buyin: 10000, stack: 10000,
    levels: [[100,200],[200,400],[300,600],[500,1000],[800,1600],[1200,2400],[2000,4000],[3000,6000]]
  }
];

/* Tournaments with many tables. `field` counts you, `hands` is how long a blind level lasts, `stake` who tends to enter. */
const LEVELS = [
  [50, 100], [75, 150], [100, 200], [150, 300], [200, 400], [300, 600], [400, 800], [600, 1200], [800, 1600], [1000, 2000], [1500, 3000], [2000, 4000],
  [3000, 6000], [4000, 8000], [6000, 12000], [8000, 16000], [10000, 20000], [15000, 30000], [20000, 40000], [30000, 60000], [40000, 80000], [60000, 120000], [80000, 160000], [100000, 200000]
];
export const EVENTS = [
  { id: 'owl', name: 'Night Owl', buyin: 50, field: 18, stack: 10000, hands: 5, stake: 0, levels: LEVELS },
  { id: 'club', name: 'City Club Open', buyin: 200, field: 45, stack: 10000, hands: 5, stake: 1, levels: LEVELS },
  { id: 'national', name: 'National Championship', buyin: 500, field: 90, stack: 10000, hands: 6, stake: 1, levels: LEVELS },
  { id: 'tour', name: 'European Tour', buyin: 1500, field: 180, stack: 10000, hands: 7, stake: 2, levels: LEVELS },

  /* Career only. A `-final` closes the season; a satellite (`seats`) pays the last six with entry to `win`. */
  { id: 'high', name: 'Super High Roller', buyin: 5000, field: 60, stack: 10000, hands: 7, stake: 3, levels: LEVELS, career: true },
  { id: 'owl-final', name: 'Night Owl Final', buyin: 100, field: 30, stack: 10000, hands: 5, stake: 0, levels: LEVELS, career: true },
  { id: 'club-final', name: 'City Club Final', buyin: 400, field: 60, stack: 10000, hands: 5, stake: 1, levels: LEVELS, career: true },
  { id: 'national-final', name: 'National Final', buyin: 1000, field: 120, stack: 10000, hands: 6, stake: 1, levels: LEVELS, career: true },
  { id: 'tour-final', name: 'European Tour Final', buyin: 3000, field: 240, stack: 10000, hands: 7, stake: 2, levels: LEVELS, career: true },
  { id: 'high-final', name: 'High Roller Final', buyin: 10000, field: 90, stack: 10000, hands: 7, stake: 3, levels: LEVELS, career: true },
  { id: 'sat-club', name: 'City Club Satellite', buyin: 40, field: 30, stack: 10000, hands: 5, stake: 0, levels: LEVELS, career: true, seats: 6, win: 'club' },
  { id: 'sat-national', name: 'National Satellite', buyin: 100, field: 30, stack: 10000, hands: 5, stake: 1, levels: LEVELS, career: true, seats: 6, win: 'national' },
  { id: 'sat-tour', name: 'European Tour Satellite', buyin: 250, field: 36, stack: 10000, hands: 5, stake: 1, levels: LEVELS, career: true, seats: 6, win: 'tour' },
  { id: 'sat-high', name: 'High Roller Satellite', buyin: 1000, field: 30, stack: 10000, hands: 5, stake: 2, levels: LEVELS, career: true, seats: 6, win: 'high' },

  /* Once a season, in the last week. `first` is the promised top prize, `day` how many hands are played before everyone goes to bed. */
  { id: 'wson', name: 'World Series of Noir', buyin: 100000, field: 120, stack: 10000, hands: 8, stake: 3, levels: LEVELS, career: true, first: 5000000, day: 25 },
  { id: 'sat-wson', name: 'World Series Satellite', buyin: 5000, field: 120, stack: 10000, hands: 5, stake: 2, levels: LEVELS, career: true, seats: 6, win: 'wson' }
];
