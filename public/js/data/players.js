// 165+ Authentic Online Poker Handles across 30 Countries
export const HANDLES = [
  // Grinder / Pro-Style
  'v1ktor_ev','solver_bro','GTO_Marek','linus_wannabe','kuba_cz','xX_3bet_Xx','river_icm','fold_eq88',
  'nitty_petr','range_adv','checkraise_uk','mincash_milo','straddle_sven','iso_ivan','polar_pete',
  'bb_defense','nut_blocker','cbet_carlos','thinval_tom','overbet_oli','ev_grinder','node_lock',
  'pio_wizard','sizing_tell','pot_odds_p','merged_m','backdoor_b','float_flop','squeeze_sq',
  'btn_steal','sb_limp','cap_range','equity_ed','icm_suicide','spr_master','multi_tablr',
  // Casual / Birth-Year / Real-Name
  'dave1989','honza_94','sarahK','mike_tx','lukas_prg','anna_m','tomas77','chris_bcn','emily_ldn',
  'jakub_brno','marco_it','sofia_88','patrik_sk','benji_01','katka_p','dan_nyc','olga_ua','jorge_mx',
  'henrik_se','nico_de','claire_fr','matteo92','filip_pl','rachel_ca','thiago_br','mikko_fi',
  'kasper_dk','liam_ie','diogo_pt','elena_gr','martin_85','petra_cz','alex_vie','steven91',
  'karel_k','veronika_s','adam_uk','kevin_nl','julian_at','elisa_ch','diego_ar','minji_kr',
  'andreas_no','chloe_au','kenji_jp','zoli_hu','radim_cz','bogdan_ro','bram_be','lucie_96',
  // Punny / Funny / Degen
  'AllInOrBust','AceRagHero','RiverRat99','DonkBetDan','TiltMachine','ShipItPlz','RunItTwice',
  'FoldPrePlz','CallingStation','FishFood42','LimpingLarry','BadBeatMagnet','PocketDeuces',
  'SuckoutSam','TwoOuterTim','MuckLife','SnapCallSally','BustoSoon','NoSetNoBet','TripsOrFold',
  'OneTimePlz','TankFold','MinClickMax','BluffCatcher','HeroCall99','FlushDrawFury','GutshotGreg',
  'ShortStackSteve','TiltCity','ZeroFoldEq','KickerPain','SlowRoll_X','LuckyDuck88','CheckRaise94',
  'RiverShark99','TiltModeOn','Gambler_Joe','Cold4Bet','SetMineSam','RunnerRunner','BinkMaster',
  // Minimalist / Gamer / Random Internet
  'k0bra','vortex7','m00nwalk','s0litude','p4nda','drift_k','zenith9','coyote_x','nebula22',
  'velvet_r','f0x_hound','pixel_ace','shadow_k','cobalt8','echo_v','sparky4','lunar_t','gravel',
  'breeze99','frost_b','quartz','saffron','cipher0','nomad_x','kestrel','obsidian','tundra7',
  'mirage_m','vandal','harbor5','n0_mercy','zephyr_k','onyx_9','prism_x','static77','raptor_v',
  // Regional / International Flavor
  'pivo_poker','schnitzel_k','mate_grind','fika_fold','sauna_shark','croissant7','espresso_ev',
  'samba_shove','maple_nuts','ramen_raise','taco_turn','paella_pot','fjord_flop','tulip_trap',
  'pierogi_pro','poutine_p','kiwi_kicker','outback_aa','bavaria_bet','vienna_vpip','prague_shark',
  'bohemia_bb','zurich_nit','oslo_over','dublin_donk','lisbon_lag','seoul_snap','tokyo_tank',
  'krakow_kk','paris_pot','ostrava_allin','plzen_p','bratislava_b','berlin_bluff','london_lag'
];
export const COUNTRIES = [
  'CZ','SK','DE','UK','US','CA','PL','SE','NL','FR','BR','FI','NO','AU','JP',
  'UA','ES','IT','AT','CH','MX','AR','KR','DK','IE','PT','GR','HU','RO','BE'
];
export const VIP_TIERS = ['Bronze','Silver','Gold','Platinum','Shark'];

// 18 Distinct Human-Like AI Personalities (with AI Adaptability IQ: 0.05 – 1.0)
export const PERSONALITIES = [
  { name: 'The Nit',           desc: 'Ultra-tight. Only enters pots with premium holdings and hates gambling.',           tight: 0.72, agg: 0.40, bluff: 0.05, call: 0.22, slow: 0.15, size: 0.60, tempo: 1.15, tiltSens: 0.4, iq: 0.55, quips: ['too rich', 'easy fold', 'waiting...'] },
  { name: 'TAG Shark',         desc: 'Tight-aggressive grinder. Disciplined preflop, relentless pressure postflop.',      tight: 0.56, agg: 0.76, bluff: 0.20, call: 0.36, slow: 0.25, size: 0.72, tempo: 1.00, tiltSens: 0.3, iq: 0.98, quips: ['wp', 'nh', 'standard'] },
  { name: 'LAG Crusher',       desc: 'Loose-aggressive specialist who barrels draws and punishes weakness.',              tight: 0.36, agg: 0.85, bluff: 0.36, call: 0.44, slow: 0.20, size: 0.85, tempo: 0.90, tiltSens: 0.6, iq: 0.90, quips: ['pressure', 'your move', 'lets go'] },
  { name: 'Calling Station',   desc: 'Hates folding any pair or draw. Rarely raises unless holding the nuts.',            tight: 0.28, agg: 0.22, bluff: 0.06, call: 0.88, slow: 0.10, size: 0.50, tempo: 0.95, tiltSens: 0.5, iq: 0.08, quips: ['gotta see it', 'i call', 'show me'] },
  { name: 'The Maniac',        desc: 'Chaotic hyper-aggressive action player. 3-bets light and overbets rivers.',         tight: 0.20, agg: 0.94, bluff: 0.52, call: 0.52, slow: 0.05, size: 1.15, tempo: 0.72, tiltSens: 1.2, iq: 0.12, quips: ['ship it!', 'all day', 'boom!'] },
  { name: 'The Trapper',       desc: 'Loves slow-playing monsters and check-raising overconfident bettors.',              tight: 0.52, agg: 0.58, bluff: 0.14, call: 0.48, slow: 0.72, size: 0.75, tempo: 1.25, tiltSens: 0.4, iq: 0.86, quips: ['gotcha', 'walked right in', 'hm'] },
  { name: 'Tilt Monster',      desc: 'Starts solid, but one bad beat sends them into reckless revenge shoves.',           tight: 0.48, agg: 0.66, bluff: 0.24, call: 0.46, slow: 0.15, size: 0.80, tempo: 0.85, tiltSens: 1.8, iq: 0.22, quips: ['unreal...', 'rigged', 'again?!'] },
  { name: 'River Rat',         desc: 'Chases gutshots and backdoor flushes far too often, praying for miracles.',         tight: 0.32, agg: 0.42, bluff: 0.18, call: 0.76, slow: 0.15, size: 0.65, tempo: 1.05, tiltSens: 0.7, iq: 0.15, quips: ['one time!', 'bink!', 'never doubt'] },
  { name: 'GTO Bot-Bro',       desc: 'Balanced bet sizes and deliberate tanking on tough spots like a solver.',           tight: 0.50, agg: 0.68, bluff: 0.24, call: 0.45, slow: 0.30, size: 0.66, tempo: 1.35, tiltSens: 0.2, iq: 1.00, quips: ['+EV', 'polarized', 'mixed freq'] },
  { name: 'Short-Stack Ninja', desc: 'Patiently waits for push-or-fold spots and jams ruthlessly over limpers.',          tight: 0.60, agg: 0.78, bluff: 0.16, call: 0.30, slow: 0.10, size: 1.05, tempo: 0.88, tiltSens: 0.5, iq: 0.68, quips: ['jam time', 'icm', 'all in'] },
  { name: 'Min-Clicker',       desc: 'Infuriating small raises and blocker bets that keep pots weirdly priced.',          tight: 0.44, agg: 0.55, bluff: 0.22, call: 0.58, slow: 0.25, size: 0.35, tempo: 1.00, tiltSens: 0.6, iq: 0.48, quips: ['just a nibble', 'info bet', 'tiny bump'] },
  { name: 'Hero Caller',       desc: 'Convinced everyone is bluffing. Snaps off big river bets with middle pair.',        tight: 0.42, agg: 0.46, bluff: 0.12, call: 0.84, slow: 0.20, size: 0.60, tempo: 1.20, tiltSens: 0.8, iq: 0.62, quips: ['you dont have it', 'i smell bluff', 'snap'] },
  { name: 'Pot-Control Pro',   desc: 'Checks back medium strength hands to keep pots small and avoid big mistakes.',      tight: 0.54, agg: 0.48, bluff: 0.12, call: 0.42, slow: 0.45, size: 0.52, tempo: 1.12, tiltSens: 0.3, iq: 0.84, quips: ['keep it small', 'check back', 'safe'] },
  { name: 'Bluff Catcher',     desc: 'Calm, observant player who floats flops and picks off multi-street bluffs.',        tight: 0.46, agg: 0.52, bluff: 0.18, call: 0.70, slow: 0.35, size: 0.65, tempo: 1.18, tiltSens: 0.4, iq: 0.94, quips: ['interesting line', 'hmm', 'nice try'] },
  { name: 'Overbet Bully',     desc: 'Uses massive pot and overbet sizings to put opponents in miserable spots.',         tight: 0.45, agg: 0.86, bluff: 0.34, call: 0.35, slow: 0.15, size: 1.25, tempo: 0.92, tiltSens: 0.9, iq: 0.60, quips: ['pay to see', 'max pain', 'fold it'] },
  { name: 'Loose Passive',     desc: 'Enters tons of pots by limping and calling, hoping to flop two pair or trips.',     tight: 0.24, agg: 0.26, bluff: 0.08, call: 0.78, slow: 0.20, size: 0.48, tempo: 1.05, tiltSens: 0.6, iq: 0.10, quips: ['see a flop', 'why not', 'gl'] },
  { name: 'Snap-Act Grinder',  desc: 'Multi-tabling speed demon who makes fast, crisp decisions every street.',           tight: 0.52, agg: 0.70, bluff: 0.22, call: 0.40, slow: 0.18, size: 0.68, tempo: 0.68, tiltSens: 0.4, iq: 0.88, quips: ['nh', 'ty', 'fast fold'] },
  { name: 'Hollywood Tanker',  desc: 'Takes dramatic pauses even with trivial decisions to throw off opponents.',         tight: 0.48, agg: 0.62, bluff: 0.26, call: 0.50, slow: 0.42, size: 0.74, tempo: 1.48, tiltSens: 0.5, iq: 0.58, quips: ['tough spot...', 'thinking...', 'ok fine'] }
];
