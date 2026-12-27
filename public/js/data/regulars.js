// The 800 regulars, by the country they play from: nickname:style:temperament, plus :f for a woman.
// These are fixed on purpose. Players keep notes on people, so never change or remove an entry;
// only add new ones. Styles and temperaments are described in players.js.
// Anything not written here (portrait, stakes, habits) follows from the nickname, see engine/people.js.
export const REGULARS = {
  CZ: `
    GTO_Marek:gto:chill kuba_cz:catcher:dramatic honza_94:click:cocky lukas_prg:tag:nervous tomas77:control:dry jakub_brno:click:grumpy
    petra_cz:trapper:friendly:f karel_k:snap:superstitious radim_cz:limper:grumpy katka_p:scared:dry:f lucie_96:trapper:dry:f pivo_poker:aces:cocky
    prague_shark:station:friendly bohemia_bb:defender:friendly ostrava_allin:short:friendly plzen_p:snap:cocky nitty_petr:nit:friendly
    veronika_s:maniac:friendly:f martin_85:tank:polite zizkov_river:tank:joker smichov_sam:aces:joker vlcak77:trapper:joker bobr_na_riveru:bomber:dry
    svejk_allin:lag:joker kapr_v_potu:tilt:superstitious knedlik_king:nit:joker utopenec:trapper:joker chachar_ova:hero:cocky pan_tlacenka:hero:cocky
    rohlik_za_dva:station:chill smazak_syr:rat:friendly kofola_kid:overbet:cocky hradec_honza:aces:dry olomouc_flop:hero:dry
    liberec_lada:overbet:grumpy budvar_ben:sets:cocky pardubak_pk:control:dry zlin_zdenek:control:chill jihlava_jim:control:friendly
    honza_z_brna:scared:dry mates_cz:sets:polite vojta_v:thief:friendly ondra_o94:hero:grumpy stepan_k:nit:grumpy terka_m:snap:chill:f
    misa_88:defender:dry:f zuzka_z:short:grumpy:f klara_hk:bomber:cocky:f barca_b:thief:friendly:f dan_z_plzne:tag:chill david_nh:overbet:nervous
    filda_f:station:dry pepa_allin:nit:dry pepa_z_depa:front:dry franta_fold:maniac:polite jarda_j:tag:polite vasek_v:tank:cocky mira_mraz:defender:dry
    libor_l:suited:joker bohous52:short:joker standa_kv:bomber:cocky luky_luk:lag:polite dedek_z_moravy:tilt:joker babovka:gto:joker:f
    moravak_mm:short:grumpy slivovice52:overbet:dry trpaslik_t:hero:joker krtek_poker:rat:nervous rumcajs_r:maniac:cocky hurvinek7:lag:dry
    kremilek_v:tank:superstitious ferda_m:tilt:friendly bublina_b:tank:grumpy sumava_sam:maniac:superstitious sokolov_s:gto:joker tabor_tom:lag:cocky
    kladno_kk:checkraise:cocky usti_nad_potem:click:joker brnak_na_tahu:click:superstitious salina_c4:cbet:cocky nocni_rozjezd:station:friendly
    posledni_metro:station:nervous desitka_prosim:short:cocky dvanactka_p:defender:polite tvarohac:short:cocky parek_v_rohliku:tag:friendly
    rizek_s_sebou:donk:dry trafika_t:trapper:dry panelacek:catcher:polite vecerka_24:catcher:chill chalupar_ch:control:chill houbar_h:tilt:dry
    zahradkar:thief:cocky tramp_jirka:trapper:dry vodak_vojta:gto:cocky hokejka_h:catcher:polite zelva_z:gto:superstitious
    jezevec_j:station:superstitious vydra_v:control:nervous sojka_s:tilt:nervous kominik_k:click:nervous sefkuchar_cz:rat:polite ajtak_a:tag:dramatic
    ucitelka_u:hero:superstitious:f ridic_tramky:defender:grumpy nadrazak:thief:cocky skladnik_s:short:polite vecny_student:tag:dry
    kolej_strahov:control:superstitious dejvice_d:click:joker karlin_k:cbet:friendly vinohrady_v:hero:joker holesovice7:hero:dry
    letna_l:passive:nervous overbet_oli:overbet:grumpy FlushDrawFury:suited:dry breeze99:maniac:cocky strejda_z_dejvic:suited:chill
    teta_kveta:checkraise:joker:f pan_domaci:checkraise:chill bramborak7:front:superstitious becherovka_b:front:nervous vikend_na_chate:lag:nervous
    lidl_kasa3:defender:joker svickova_se_6:sets:dramatic honza_na_turnu:suited:grumpy tereza_t:thief:chill:f mirek_dusin_ne:cbet:superstitious
    dalnice_d1:front:grumpy vlak_ma_zpozdeni:defender:chill ctyrka_do_porubky:suited:nervous krkonos_k:cbet:nervous znojmo_z:front:friendly
    trebic_t:donk:friendly opava_op:thief:dry karvina_kv:cbet:cocky chodov_ch:donk:nervous prosek_pp:bomber:joker zubar_na_tiltu:nit:grumpy
    bedna_piv:aces:grumpy ranni_smena:checkraise:superstitious pani_z_pokladny:cbet:dry:f hospoda_u_lva:suited:dramatic eliska_e:defender:joker:f
    adela_a:sets:dry:f nikol_n:suited:superstitious:f marketa_m:checkraise:friendly:f`,
  SK: `
    patrik_sk:front:friendly bratislava_b:station:friendly spr_master:catcher:superstitious bryndza_bb:tilt:cocky halusky_ha:rat:superstitious
    tatranec_t:passive:chill kosice_kk:tilt:nervous zilina_zo:trapper:dry trnava_tt:tank:dramatic nitra_nr:nit:cocky presov_po:tank:nervous
    poprad_pp:click:dry matus_m:tank:joker juraj_j:hero:dramatic miso_sk:maniac:cocky zuzana_sk:station:superstitious:f janko_h:lag:grumpy
    peto_p:hero:friendly marek_ba:overbet:polite katka_ke:lag:cocky:f tomino_t:lag:grumpy rado_r:gto:chill stevo_s:passive:friendly
    lubo_l:short:dramatic dusan_d:thief:dry kofola_sk:gto:dramatic horalka_h:scared:superstitious demanovka:catcher:nervous zbojnik_jj:bomber:chill
    parenica_p:snap:dramatic dunaj_dd:click:dramatic orava_o:sets:dry liptov_l:hero:chill vinea_v:limper:chill robo_z_ba:sets:joker
    simona_sk:click:chill:f fero_f:checkraise:grumpy palo_z_popradu:aces:friendly skalica_s:thief:dramatic bansky_bb:front:polite
    martinus_mt:suited:grumpy ruzomberok_r:front:friendly lokse_l:aces:nervous zincica_z:limper:dry tatranka_tt:front:polite
    miska_m:aces:superstitious:f lenka_ke:thief:grumpy:f jana_ba:limper:polite:f samo_s:donk:dry`,
  DE: `
    schnitzel_k:sets:chill bavaria_bet:short:dry berlin_bluff:defender:dry nico_de:bomber:nervous merged_m:short:friendly shadow_k:passive:chill
    kai_hamburg:tag:superstitious jonas_koeln:aces:chill lena_muc:tilt:grumpy:f felix_ffm:click:nervous bjoern_b:gto:polite moritz_m:suited:friendly
    tatort_til:snap:chill currywurst36:front:dramatic kiez_kalle:station:chill ruhrpott_ralf:passive:chill spaetzle_s:trapper:polite
    dresden_dirk:catcher:friendly hansa_h:rat:friendly brezn_ben:passive:chill florian_f:tag:cocky uwe_u:tag:chill ulf_stuttgart:tilt:superstitious
    annika_de:rat:superstitious:f autobahn_a:cbet:joker feierabend_f:tag:polite pils_peter:catcher:cocky leberkas_leo:sets:nervous
    sascha_s:hero:friendly jule_b:nit:chill:f tobi_ks:tag:cocky nadine_n:hero:grumpy:f bremen_bb:passive:dramatic kartoffel_k:rat:grumpy
    gartenzwerg:maniac:joker wolf_w87:scared:superstitious steffi_l:aces:friendly:f dieter_d62:short:dry malte_hh:thief:joker range_adv:sets:polite
    OneTimePlz:nit:superstitious cobalt8:bomber:cocky dortmund_dd:suited:superstitious stau_auf_a3:bomber:dramatic kaffee_k:cbet:superstitious
    mettbroetchen:defender:grumpy heike_h:front:grumpy:f anke_a:thief:dry:f timo_t:front:chill hannover_h:limper:dry ostsee_o:aces:chill`,
  UK: `
    checkraise_uk:checkraise:friendly emily_ldn:tag:grumpy:f dave1989:snap:joker adam_uk:maniac:grumpy london_lag:lag:friendly harbor5:lag:cocky
    mincash_milo:tag:grumpy sarahK:suited:joker:f pot_odds_p:catcher:chill squeeze_sq:tilt:joker gravel:catcher:chill BluffCatcher:catcher:friendly
    LimpingLarry:limper:friendly brummie_bob:control:grumpy geordie_g:control:friendly leeds_lee:overbet:dramatic manc_mike:rat:chill
    scouse_sam:tilt:chill yorkshire_t:cbet:cocky cuppa_tea:tank:nervous fish_n_chips:tag:dry glasgow_gaz:hero:grumpy welsh_w:rat:chill
    dai_cardiff:thief:chill ollie_o:donk:dramatic nans_biscuits:sets:grumpy pub_quiz_p:tilt:superstitious sunday_roast:hero:nervous
    tube_strike:tilt:polite callum_c:rat:dry harry_h91:control:dry beth_b:tag:chill:f gareth_g:hero:dramatic queue_jumper:nit:chill
    rainy_monday:control:dramatic sophie_uk:overbet:joker:f nigel_n:tank:cocky xX_3bet_Xx:overbet:superstitious sb_limp:limper:dry
    NoSetNoBet:cbet:dramatic ZeroFoldEq:station:polite f0x_hound:catcher:joker onyx_9:bomber:dramatic bristol_b:sets:chill kettle_on:scared:nervous
    norfolk_n:cbet:dry biscuit_tin:front:superstitious darts_dave:limper:superstitious hannah_h:donk:polite:f lucy_l:aces:joker:f
    wigan_w:sets:superstitious`,
  PL: `
    filip_pl:station:chill pierogi_pro:tank:friendly krakow_kk:rat:dry drift_k:control:polite zubrowka_z:gto:grumpy warszawa_w:catcher:dry
    gdansk_g:click:joker wojtek_w:tag:friendly kasia_k:overbet:joker:f bartek_b:station:friendly piotrek_p:control:dramatic lodz_l:snap:friendly
    pawel_pl:thief:friendly ania_a:catcher:dry:f michal_wro:sets:chill kebab_o_trzeciej:lag:joker zurek_z:overbet:cocky janusz_j:rat:dry
    grazyna_g:control:chill:f tomek_t88:short:chill poznan_p:tank:joker szymon_s:lag:joker zapiekanka:gto:dramatic karol_kat:catcher:polite
    magda_m:short:cocky:f maciek_m:tilt:dramatic oscypek_o:control:joker krzysiek_k:maniac:dry ola_pl:station:chill:f thinval_tom:tag:cocky
    MinClickMax:click:grumpy lunar_t:nit:nervous rosol_w_niedziele:limper:friendly szczecin_s:aces:nervous bigos_b:cbet:dramatic
    zosia_z:defender:polite:f agnieszka_a:limper:joker:f lublin_l:suited:superstitious maly_fiat:defender:polite`,
  AT: `
    alex_vie:donk:superstitious julian_at:rat:superstitious vienna_vpip:gto:dry mozart_m:click:nervous sacher_s:tag:friendly salzburg_s:tank:polite
    graz_g:tank:grumpy linz_l:bomber:superstitious wiener_w:station:polite matthias_at:defender:friendly tirol_t:control:grumpy
    almhuette_a:donk:friendly lisa_at:maniac:dramatic:f kaiserschmarrn:maniac:joker beisl_b:cbet:friendly knoedel_k:thief:cocky
    innsbruck_i:limper:superstitious heuriger_h:defender:nervous sepp_s:scared:polite`,
  HU: `
    zoli_hu:maniac:friendly gulyas_g:trapper:chill budapest_b:checkraise:dry lacika_l:short:dry balazs_b:thief:joker eszter_e:scared:dramatic:f
    palinka_p:trapper:grumpy szeged_sz:station:dramatic gabor_g:lag:dramatic kristof_k:overbet:cocky debrecen_d:tank:joker langos_l:snap:grumpy
    tamas_hu:suited:friendly reka_r:passive:joker:f pecs_p:scared:cocky turo_rudi_t:checkraise:polite dora_d:limper:joker:f bence_b:cbet:polite`,
  SE: `
    straddle_sven:catcher:grumpy fika_fold:rat:joker henrik_se:scared:dramatic linus_wannabe:trapper:dry quartz:short:superstitious
    stockholm_s:control:cocky johan_j:tank:chill lagom_l:scared:chill emma_se:lag:dry:f surstromming:short:dramatic gbg_glenn:catcher:cocky
    malmo_m:hero:polite oskar_o:catcher:grumpy kanelbulle_k:donk:friendly viktor_se:maniac:superstitious axel_a:overbet:dry backdoor_b:trapper:dramatic
    TiltCity:tilt:dry obsidian:snap:joker uppsala_u:checkraise:grumpy knackebrod_k:limper:joker elin_e:bomber:polite:f norrland_n:cbet:polite`,
  NL: `
    kevin_nl:lag:joker tulip_trap:tilt:chill velvet_r:checkraise:dry stroopwafel:tank:polite daan_d:catcher:superstitious
    rotterdam_r:tank:superstitious fiets_f:lag:chill sanne_s:sets:chill:f bitterballen:snap:grumpy joost_j:bomber:joker utrecht_u:catcher:grumpy
    kaas_k:tilt:chill jeroen_nl:lag:superstitious lotte_l:suited:dry:f icm_suicide:gto:polite RiverShark99:overbet:dramatic static77:maniac:joker
    haring_h:scared:chill eindhoven_e:donk:cocky femke_f:donk:superstitious:f hagelslag_h:thief:polite`,
  FR: `
    claire_fr:tank:dry:f croissant7:tag:dry paris_pot:lag:friendly sizing_tell:snap:dramatic camembert_c:lag:nervous lyon_l:trapper:friendly
    marseille13:overbet:friendly antoine_a:passive:friendly baguette_b:nit:cocky julien_j:hero:nervous manon_m:passive:superstitious:f
    pastis_p:gto:chill theo_t:rat:grumpy bretagne_b:trapper:superstitious apero_a:click:polite camille_c:tag:nervous:f bordeaux_b:sets:grumpy
    fromage_f:bomber:dry lille_l:thief:nervous chloe_fr:checkraise:polite:f nantes_n:aces:cocky`,
  FI: `
    mikko_fi:trapper:friendly sauna_shark:station:friendly polar_pete:maniac:joker frost_b:snap:chill tundra7:tilt:grumpy helsinki_h:passive:cocky
    perkele_p:tilt:grumpy jari_j:trapper:polite salmiakki_s:suited:friendly aino_a:tilt:dry:f tampere_t:short:chill karhu_k:scared:friendly
    ville_v:tag:chill equity_ed:checkraise:dramatic SlowRoll_X:trapper:cocky prism_x:hero:cocky oulu_o:bomber:chill mokki_m:front:dramatic
    aki_a:cbet:friendly sanna_f:limper:friendly:f`,
  NO: `
    andreas_no:hero:superstitious fjord_flop:hero:dramatic oslo_over:rat:friendly nomad_x:thief:polite bergen_b:cbet:grumpy brunost_b:rat:dramatic
    magnus_m:checkraise:cocky ingrid_i:aces:friendly:f tromso_t:hero:dry lars_l:overbet:superstitious kvikk_lunsj:bomber:friendly
    PocketDeuces:suited:friendly k0bra:limper:polite stavanger_s:scared:joker hytte_h:bomber:dry silje_s:bomber:chill:f kjell_k:sets:dramatic`,
  DK: `
    kasper_dk:station:dry nordlys_n:snap:grumpy smorrebrod:trapper:joker mads_m:short:nervous aarhus_a:trapper:polite hygge_h:front:chill
    freja_f:passive:polite:f soren_s:rat:dramatic odense_o:maniac:dramatic rasmus_r:passive:nervous RunItTwice:nit:superstitious BinkMaster:short:joker
    aalborg_a:defender:cocky polse_p:front:cocky mette_m:suited:chill:f anders_an:cbet:dry`,
  ES: `
    chris_bcn:nit:joker cbet_carlos:cbet:friendly paella_pot:defender:grumpy sofia_88:control:nervous:f bb_defense:defender:dry madrid_m:passive:dry
    siesta_s:trapper:chill tortilla_t:tank:dry javi_j:nit:dramatic lucia_l:limper:chill:f sevilla_s:nit:polite churros_ch:nit:dry pablo_p:tilt:cocky
    valencia_v:short:polite marta_es:lag:superstitious:f BustoSoon:lag:friendly nebula22:passive:nervous bilbao_b:scared:polite gazpacho_g:thief:grumpy
    carmen_c:limper:grumpy:f churro_loco:checkraise:friendly malaga_mm:scared:joker`,
  IT: `
    marco_it:tag:joker matteo92:overbet:friendly espresso_ev:front:cocky fold_eq88:gto:dry napoli_n:tank:dramatic giulia_g:control:dry:f
    carbonara_c:rat:joker luca_l:hero:grumpy vespa_v:maniac:chill torino_t:snap:chill nonna_n:trapper:nervous:f lorenzo_l:snap:cocky roma_r:sets:joker
    francesca_f:trapper:nervous:f polpette_p:click:joker MuckLife:donk:dramatic s0litude:station:nervous bologna_b:aces:friendly
    tiramisu_t:bomber:chill chiara_c:cbet:joker:f palermo_p:thief:joker gnocchi_g:checkraise:chill`,
  PT: `
    diogo_pt:maniac:chill lisbon_lag:lag:dry saffron:click:dry porto_p:aces:grumpy bacalhau_b:passive:superstitious joao_j:catcher:dramatic
    pastel_de_nata:nit:chill ines_i:snap:nervous:f fado_f:station:dramatic tiago_t:donk:friendly algarve_a:snap:grumpy coimbra_c:suited:polite
    francesinha_f:defender:dramatic beatriz_b:front:joker:f braga_b:scared:friendly`,
  IE: `
    liam_ie:overbet:chill dublin_donk:donk:dry FoldPrePlz:nit:friendly galway_g:front:dramatic cork_c:station:grumpy sean_s:sets:dry
    guinness_g:suited:dry aoife_a:passive:friendly:f paddy_p:snap:dry craic_c:control:chill limerick_l:suited:cocky ciara_c:cbet:chill:f
    rain_again_r:scared:nervous tayto_t:checkraise:cocky`,
  BE: `
    bram_be:gto:dry cap_range:scared:friendly waffle_w:defender:friendly antwerp_a:thief:cocky frituur_f:hero:polite lukas_be:snap:polite
    ghent_g:control:superstitious brugge_b:cbet:chill praline_p:suited:joker noor_n:front:superstitious:f leuven_l:limper:chill`,
  CH: `
    elisa_ch:snap:dry:f zurich_nit:nit:grumpy node_lock:gto:friendly fondue_f:nit:polite bern_b:control:friendly reto_r:station:joker
    toblerone_t:trapper:dramatic rosti_r:aces:dramatic basel_b:scared:cocky raclette_r:defender:cocky luzern_l:donk:nervous nina_ch:suited:dramatic:f`,
  GR: `
    elena_gr:tag:superstitious:f kestrel:control:polite souvlaki_s:nit:grumpy nikos_n:cbet:grumpy athens_a:bomber:nervous frappe_f:donk:grumpy
    yiannis_y:snap:polite thessaloniki_t:limper:nervous gyros_g:sets:superstitious katerina_g:donk:joker:f crete_c:checkraise:nervous`,
  RO: `
    bogdan_ro:lag:cocky TwoOuterTim:rat:grumpy mamaliga_m:gto:superstitious cluj_c:thief:superstitious andrei_a:short:grumpy
    bucuresti_b:overbet:nervous ioana_i:sets:friendly:f mici_m:trapper:grumpy radu_r:catcher:dry timisoara_t:defender:dramatic
    sarmale_s:aces:superstitious brasov_b:sets:nervous alina_a:lag:polite:f`,
  UA: `
    v1ktor_ev:bomber:grumpy olga_ua:catcher:chill:f iso_ivan:overbet:dramatic zephyr_k:aces:dry kyiv_k:tank:dry borshch_b:overbet:friendly
    taras_t:rat:nervous lviv_l:tag:dry oksana_o:short:superstitious:f odesa_o:defender:superstitious dmytro_d:click:dry varenyk_v:cbet:cocky
    salo_s:click:friendly dnipro_d:defender:chill poltava_p:cbet:nervous halushka_h:donk:chill:f kharkiv_k:donk:polite`,
  US: `
    mike_tx:passive:cocky dan_nyc:tilt:polite steven91:rat:polite Gambler_Joe:thief:nervous HeroCall99:hero:friendly solver_bro:gto:friendly
    float_flop:catcher:dry btn_steal:thief:dry AllInOrBust:short:friendly AceRagHero:aces:dry RiverRat99:rat:friendly DonkBetDan:donk:cocky
    ShipItPlz:front:cocky CallingStation:station:grumpy FishFood42:passive:grumpy BadBeatMagnet:tilt:grumpy SnapCallSally:station:dry:f
    GutshotGreg:rat:friendly KickerPain:tag:cocky LuckyDuck88:trapper:joker n0_mercy:maniac:cocky vandal:maniac:dry raptor_v:catcher:joker
    vegas_vic:passive:polite jersey_j:sets:friendly tyler_t:nit:polite boston_b:snap:nervous denver_d:donk:grumpy nasty_nate:passive:grumpy
    chicago_ch:scared:dry bbq_brisket:maniac:dry route66_r:scared:superstitious cowboy_c:control:joker jenny_pdx:gto:grumpy:f philly_p:hero:cocky
    coach_k:snap:friendly motel_6_outs:passive:dramatic grandma_shoves:station:joker:f derek_d:bomber:friendly taco_tuesday:click:superstitious
    seattle_rain:limper:cocky river_icm:bomber:cocky pio_wizard:gto:friendly SuckoutSam:rat:cocky TripsOrFold:catcher:friendly
    ShortStackSteve:short:cocky m00nwalk:gto:cocky pixel_ace:aces:friendly cipher0:maniac:polite ohio_o:limper:dramatic phoenix_p:lag:dramatic
    tailgate_t:suited:polite megan_m:cbet:dry:f diner_pancakes:scared:chill texas_two_step:suited:friendly nola_n:front:joker
    laundry_day_l:suited:nervous jackpot_jan:checkraise:grumpy:f`,
  CA: `
    rachel_ca:checkraise:dramatic:f maple_nuts:tank:chill poutine_p:nit:friendly ev_grinder:front:dry multi_tablr:snap:dry
    CheckRaise94:checkraise:grumpy coyote_x:aces:grumpy echo_v:gto:polite toronto_t:station:cocky zamboni_z:checkraise:dry vancouver_v:snap:friendly
    moose_m:click:dry hockey_h:click:cocky timbits_t:maniac:nervous calgary_c:defender:superstitious montreal_m:tank:dramatic
    nut_blocker:catcher:nervous TankFold:tank:friendly sparky4:click:dramatic winnipeg_w:front:nervous maple_syrup_m:thief:superstitious
    ottawa_o:checkraise:dry halifax_h:donk:dramatic meghan_yyc:aces:dramatic:f`,
  BR: `
    thiago_br:front:cocky samba_shove:maniac:grumpy TiltMachine:tilt:friendly vortex7:tag:joker rio_r:short:dry feijoada_f:trapper:cocky
    bruno_b:control:cocky caipirinha_c:tank:grumpy camila_c:click:dry:f sampa_s:gto:chill rafa_r:passive:joker coxinha_c:nit:dramatic
    gustavo_g:scared:grumpy brigadeiro:gto:cocky anna_m:lag:chill:f TiltModeOn:tilt:friendly curitiba_c:scared:nervous pao_de_queijo:aces:polite
    bahia_b:checkraise:nervous larissa_l:limper:dramatic:f acai_a:scared:polite`,
  AR: `
    diego_ar:maniac:nervous mate_grind:tag:dramatic mirage_m:passive:friendly asado_a:lag:grumpy baires_b:overbet:cocky facu_f:front:dry
    tango_t:click:polite empanada_e:control:polite nahuel_n:short:grumpy rosario_r:defender:grumpy milanesa_mm:bomber:polite sol_s:limper:chill:f
    cordoba_c:donk:joker`,
  MX: `
    jorge_mx:passive:friendly taco_turn:snap:dry RunnerRunner:control:dry tequila_t:donk:friendly cdmx_c:aces:grumpy guadalajara_g:overbet:dry
    mole_m:tilt:dramatic lupita_l:click:friendly:f elote_e:maniac:friendly monterrey_m:bomber:grumpy al_pastor_a:cbet:friendly paola_p:limper:polite:f
    oaxaca_o:aces:polite`,
  AU: `
    chloe_au:nit:dry:f kiwi_kicker:limper:cocky outback_aa:rat:dramatic Cold4Bet:overbet:chill sydney_s:passive:dry vegemite_v:rat:cocky
    brisbane_b:tilt:dramatic roo_r:nit:nervous melbourne_m:overbet:chill bondi_b:station:joker mate_m:station:cocky benji_01:maniac:dramatic
    SetMineSam:sets:dry:f perth_p:sets:cocky meat_pie_m:defender:nervous kylie_k:donk:joker:f hobart_h:sets:polite thongs_n_shorts:limper:nervous`,
  JP: `
    kenji_jp:click:friendly ramen_raise:hero:chill tokyo_tank:tank:friendly p4nda:gto:nervous osaka_o:trapper:superstitious yuki_y:snap:superstitious:f
    gyoza_g:overbet:grumpy kyoto_k:gto:dry haruka_h:sets:friendly:f sapporo_s:limper:joker onigiri_o:donk:chill sakura_s:checkraise:superstitious:f
    kobe_k:thief:dramatic`,
  KR: `
    minji_kr:short:nervous:f seoul_snap:passive:dry zenith9:nit:nervous kimchi_k:overbet:polite busan_b:bomber:friendly jihoon_j:gto:nervous
    soju_s:click:chill incheon_i:scared:grumpy bibimbap_b:suited:cocky soyeon_s:checkraise:joker:f daegu_d:bomber:superstitious`
};
