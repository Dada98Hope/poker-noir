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
