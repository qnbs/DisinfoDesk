import type { Language } from '../types';

/**
 * How people put a narrative into words without naming it. One line is one way to say it: every group between " + "
 * has to occur, in any order; a group that starts with "!" must not occur. "|" separates alternatives, "@name" stands for
 * the words in `claimConcepts.ts`. A word matches from its start; up to three letters or "$" at the end: only the whole
 * word; "*" at the start: also inside a word; "_" is a space. Text is compared in lower case, without umlauts and accents,
 * "ss" for "ß"; the German "ge" and "zu" inside a verb are ignored.
 *
 * A plain fact about the subject must not match: a line needs the intent, the deception or the impossible part.
 * A match says that a sentence resembles the narrative. It says nothing about whether the sentence is true.
 */
type Patterns = Readonly<Record<Language, readonly string[]>>;

/** Entries whose title names something that exists: only with a suspicion is a sentence about it a claim. */
export const REAL_THINGS: ReadonlySet<string> =
  new Set(['t21', 't25', 't32', 't34', 't36', 't42', 't43', 't45', 't46', 't51', 't52', 't53', 't54', 't55', 't64', 't71']);

/** What turns the mention of a real thing into a claim. */
export const SUSPICION = '@fake|@hide|@intent|@alien|@kill|@depopulate|@ruling|@control';

export const CLAIM_PATTERNS: Readonly<Record<string, Patterns>> = {
  t2: {
    de: [
      'kondensstreifen|chemtrail|*streifen$|linien_am|striche_am|weissen_linien|weisse_linien|weissen_striche|was_flugzeuge|hinter_den_flugzeugen|hinter_flugzeugen|flugzeugabgase + gift|giftcocktail|chemikalie|chemie|spruh|aluminium|barium|@intent|@control|krank|@hide|@depopulate',
      'flugzeug|flieger$|jets$|piloten|airline|fluggesellschaft|himmel|luft$ + verspruh|spruhen|spruht|bespruh|abspruh|spruhflug|ausbring + !feld$|felder|acker|insekten|parfum|waldbrand|brande$|feuer$|losch',
      'flugzeug|flieger$|jets$|himmel + gift|chemikalie|chemisch|barium|schwermetall|nanopartikel + uns$|wir$|streifen|menschen|bevolkerung|krank|@intent|@hide|verteil|ablassen|bringen$|himmel|luft$',
      'himmel|sonne$ + geoengineering|verdunkel|abgedunkelt + @intent|@agency|@elite|flugzeug|gates',
    ],
    en: [
      'contrail|contrails|chemtrail|trails$|white_trails|behind_jets|behind_planes|behind_the_planes|lines_in_the_sky|lines_behind|stripes_in_the_sky|clouds_from_planes|vapor_trail|vapour_trail|white_lines|streaks + chemical|poison|toxic|toxin|toxins|spray|aluminum|aluminium|barium|@intent|@control|sick|@hide|@depopulate',
      'plane|planes|airplane|aircraft|jets$|airliner|airline|pilots|sky$|skies$|air$ + spray|sprayed|spraying + !crop|field|perfume|paint|mosquito|firefight|fire$|fires$|wildfire',
      'plane|planes|airplane|aircraft|jets$|sky$|skies$ + chemical|poison|toxic|toxin|toxins|barium|heavy_metal|nanoparticle + us$|our$|trail|people|population|@intent|@hide|drop|dump|release',
      'sky$|sun$ + geoengineer|dimming|blocking|block_out + @intent|@agency|@elite|gates|planes',
    ],
  },
  t3: {
    de: [
      'echsenmensch|reptilienmensch|gestaltwandler|reptiloid|echsenwesen|echsenrasse|reptilienrasse|reptilienwesen|formwandler',
      'echse|reptil|schlangenmensch|kaltblut + @rulers|@elite|@ruling|menschengestalt|menschenkostum|verkleid|getarnt|maske$|bill_gates|zuckerberg|merkel|obama|biden|blutlinie|unter_uns',
    ],
    en: [
      'lizard_people|lizard_men|lizardmen|lizard_person|shape-shift|shapeshift|shape_shift|reptilian|lizard_overlord',
      'lizard|reptile|cold-blooded + @rulers|@elite|@ruling|disguise|human_form|human_skin|human_suit|wearing_human|bill_gates|zuckerberg|obama|biden|bloodline|among_us',
    ],
  },
  t4: {
    de: [
      'mondlandung|mondlandungen|mondflug|mondfluge|apollo|mondmission + @fake|@hide|studio|filmstudio|gedreht|gefilmt|hollywood|kubrick|nie$|niemals|betrug|unmoglich|kulisse',
      'mond$ + nie$|niemals|niemand|kein$|nicht$|keiner$ + mensch|keiner$|1969|astronaut|amerikaner|usa$|nasa$|armstrong|aldrin|wir$|jemand|niemand + betreten|gelandet|landen|landet|gewesen|war$|waren$|oben$|geflogen|flog$|gesetzt|gelaufen|herumgelaufen|spaziert|fuss$',
      'mond$ + @fake|studio|filmstudio|kulisse|kubrick + mensch|astronaut|amerikaner|usa$|nasa$|armstrong|aldrin|landung|bilder|aufnahmen|fotos|video',
      'mond$|astronaut + flagge|fahne$|schatten$|sterne$|van-allen|strahlungsgurtel + weht$|wehte|flatter|falsch|fehlen|@fake|uberlebt|beweis|kein$|keine$',
    ],
    en: [
      'moon_landing|moon_landings|lunar_landing|lunar_landings|apollo|moon_mission|moon_missions + @fake|@hide|studio|filmed|hollywood|kubrick|never|sound_stage|film_set|movie_set|impossible',
      'moon$ + @never + man$|men$|human|humans|astronaut|americans$|nasa$|armstrong|aldrin|we$|anybody|anyone|nobody|no_one|they$ + walk|walked|set_foot|stepped|landed|land$|been_to|been_on|went|gone|go$|reached|made_it',
      'moon$ + @fake|studio|film_set|kubrick|sound_stage + kubrick|studio|man$|men$|human|astronaut|americans$|nasa$|armstrong|aldrin|landing|pictures|photos|footage|video',
      'moon$|astronaut + flag$|shadows$|stars$|van_allen|radiation_belt + wave$|waving|waved|waves$|wrong$|missing|@fake|survived|wind$|proves|proof|no$|flutter',
    ],
  },
  t5: {
    de: [
      'weltregierung|weltherrschaft|eine-welt-regierung|einheitsregierung|neue_weltordnung|neuen_weltordnung|weltdiktatur|weltstaat|hinter_allen_regierungen|hinter_den_regierungen|hinter_jeder_regierung',
      '@elite + @world + @ruling|@intent + !kleine_firma|kleinen_firma|kleines_unternehmen|familienbetrieb',
      'eine$|einzige|einzigen|gemeinsame + regierung$|staat$ + fur_alle|ganze_welt|ganzen_welt|alle_lander|gesamte_welt|gesamten_planeten|alle_menschen + eine_regierung|einzige|einzigen|ein_staat|einem_staat|errichten',
      'regierungen|politiker|staatschefs|parteien|kanzler|prasident + marionette|puppen$|ferngesteuert|handlanger|befehle_von|ausfuhrende',
      'nationalstaat|nationalstaaten|nationen$|lander$|grenzen$ + abschaff|aufgelost|auflosen|zerstor + @elite|@intent|weltweit',
    ],
    en: [
      'world_government|world_domination|global_government|one-world|new_world_order|world_dictatorship|single_government|one_world',
      '@elite + @world + @ruling|@intent + !small_company|small_business|family_business',
      'one_government|a_single_government|same_government + everyone|everybody|whole_world|entire_world|all_countries|the_world|the_planet|all_of_us',
      'governments|politician|world_leaders|presidents|president|parties + puppet|puppets|marionette|taking_orders|take_orders|strings$|answer_to',
      'nations$|countries$|borders$|sovereignty + abolish|dissolve|destroy|erase + @elite|@intent|global$',
    ],
  },
  t6: {
    de: ['5g|mobilfunk|handymast|handymasten|sendemast|funkmast|mobilfunkmast|handystrahl|funkturm + gedanken|gehirnwasch|willen$|willenlos|@control|corona|covid|virus|viren$|pandemie|gefugig|uberwach|waffe|@depopulate|@intent|@hide|krank$|krebs|vogel_sterben|tot$|tote$|umbring|gelenkt'],
    en: ['5g|phone_mast|phone_masts|cell_tower|phone_tower|cell_phone_tower|mobile_mast|cellphone_tower|phone_towers|cell_towers + mind$|minds$|thoughts|brainwash|@control|corona|covid|coronavirus|virus|pandemic|spy$|spying|surveil|weapon|@depopulate|@intent|@hide|sick$|cancer|ill$|kills|killing|dead_birds'],
  },
  t7: {
    de: [
      'tiefer_staat|tiefen_staat|tiefe_staat|deep_state|schattenstaat|staat_im_staat',
      '@rulers|satanist|eliten + padophil|kinderschander|kinderhandel|kinderhandler|kinder_missbrauch|satanisch|satansanbeter|satanist|satan$',
      'trump + rettet|retter|befreit|kampft + kinder$|elite|sumpf|satan|padophil|geheim|welt$|@hide',
    ],
    en: [
      'deep_state|state_within_a_state|the_storm_is_coming|where_we_go_one',
      '@rulers|elites|democrats|washington|@hide + pedophile|paedophile|pedophiles|paedophiles|child_trafficking|trafficking_children|child_sex|ring_of|satanic|satanist|satan$|worship_satan|abusing_children',
      'trump + save|saves|saving|rescue|fighting|chosen|defeat + children|elite|swamp|satan|pedophile|paedophile|secret|cabal|deep',
    ],
  },
  t9: {
    de: [
      'umvolkung|umvolken|bevolkerungsaustausch|grosser_austausch|grosse_austausch|grossen_austausch|volksaustausch|volkstod|ersetzungsmigration',
      '@native + @migrant|fremd + austausch|ausgetauscht|ersetz|verdrang|umvolk|ausrott|ausgerott|ausgeloscht|abgeschafft|abschaffen + @intent|@elite|durch$|soll$|sollen$|will$|wollen$',
      '@native + austausch|ausgetauscht|ersetzt$|ersetzen$|verdrangt|abgeschafft|abschaffen|ausgerottet|aussterben + @intent|@elite|soll$|sollen$|will$|wollen$|regierung|politik',
      '@native|uns$ + minderheit + gemacht|machen$|eigenen_land|@intent',
      '@migrant + @intent|@elite|holt$|holen$|reingeholt|ins_land + @native|@people + ersetz|minderheit|verdrang|austausch|auszutausch|schwach|zerstor|mehrheit|abschaff|verschwinden|aussterben|loswerden',
    ],
    en: [
      'white_genocide|great_replacement|population_replacement|replacement_migration',
      '@native + @migrant|others_from + replac|outbreed|swap|swapped|wiped_out|wipe_out|exterminat|erase|displac|supplant',
      '@native + being_replaced|be_replaced|replace_us|replaced$|outbred|bred_out|being_bred|erased|dying_out + @intent|@elite|government|politician|by$|out_of|own_countr',
      '@native|us$|we$ + minority + own_country|make_us|making_us|turn_us|turned|@intent|made_into',
      '@migrant + @intent|@elite|brought_in|bring_in|bringing_in|importing|shipped_in|flood + replac|outnumber|minority|majority|destroy_our|weaken|new_voters|replace',
    ],
  },
  t10: {
    de: ['erde$|erdkugel|planet$|erdball + hohl$|hohle$|hohlraum|innen_leer', 'im_inneren|im_innern|erdinner|unter_der_erde|unter_unseren_fussen|tief_in_der + erde$|erdinner|erdkern|fussen + zivilisation|volk$|volker|wesen$|leben_menschen|bewohnt|eingang|eingange|rasse$|sonne$|stadte$|@alien'],
    en: ['earth$|planet$|globe$ + hollow', 'inside|beneath|interior|inner$|underneath|under_our_feet|center_of|centre_of + earth$|planet$|feet$ + civilization|civilisation|people_living|beings|entrance|race$|another_sun|cities$|@alien|inhabited'],
  },
  t11: {
    de: ['komet|kometen|asteroid|meteorit|eiszeit|sintflut + hochkultur|vergessene_zivilisation|untergegangene_zivilisation|vergessene_kultur|versunkene_kultur|uralte_zivilisation|verschollene'],
    en: ['comet|asteroid|meteor|ice_age|great_flood + lost_civilization|lost_civilisation|forgotten_civilization|forgotten_civilisation|advanced_civilization|advanced_civilisation|ancient_civilization|ancient_civilisation|high_culture'],
  },
  t12: {
    de: ['sonne$|sterne$|stern$|universum|weltall|kosmos|planeten$ + elektrisch|elektrizitat|strom$|plasma$ + statt|nicht$|keine$|werden$|angetrieben|leuchte|schwerkraft|gravitation|besteht|verbunden'],
    en: ['sun$|stars$|universe|cosmos|galaxies|planets$ + electric|electricity|electrical|plasma$ + not$|instead|powered|driven|gravity|runs_on|shine|connected|held_together|is_electric'],
  },
  t13: {
    de: ['truman|geheimkomitee|geheimgruppe|geheimausschuss|geheimes_gremium|geheimen_gremium + @alien', 'geheim|streng_geheim + komitee|gruppe$|ausschuss|gremium|kommission|zwolf$ + @alien'],
    en: ['truman|secret_committee|secret_group|secret_panel + @alien', 'secret|top-secret|hidden|classified + committee|group$|panel$|commission|twelve + @alien'],
  },
  t14: {
    de: ['hologramm|hologramme|projektion|projizier|projiziert|laser$ + himmel$|weltall + messias|gott$|jesus|invasion|religion|@alien|@fake|@intent|wiederkunft', 'vorgetauscht|inszeniert|gefalscht|falsche$ + invasion|ausserirdische + ausserirdisch|alien|angriff'],
    en: ['hologram|holograms|projection|projected|projecting|project$|lasers$ + sky$|heavens + messiah|god$|jesus|invasion|religion|@alien|@fake|second_coming', 'fake|faked|staged|stage$|pretend + alien_invasion|alien_attack|invasion_by_aliens|ufo_invasion|invasion_from_space'],
  },
  t15: {
    de: ['fernwahrnehm|hellseh|hellsicht|telepath|ubersinnlich|gedankenkraft|psi$|parapsycho + cia$|geheimdienst|militar|spion|armee|agenten'],
    en: ['psychic|remote_view|clairvoyan|telepath|esp$|mind_power|mental_powers|extrasensory + cia$|spy$|spies$|spying|military|army$|agents|intelligence_agenc|pentagon'],
  },
  t16: {
    de: ['kennedy|kennedys|jfk + @agency|@intent|@hide|oswald|mafia|zweiter_schutze|zweiten_schutzen|mehrere_schutzen|nicht_allein|johnson|kuba|castro + @kill|schutze|schutzen|tod$|tater|dahinter|@hide|sterben|schoss$|schuss|schusse + !oswald_hat|oswald_schoss|oswald_erschoss|oswald_totete|von_oswald', 'oswald + nicht_allein|nicht_der_tater|unschuldig|sundenbock|bauernopfer|nur_ein_werkzeug'],
    en: ['kennedy|kennedy\'s|jfk|jfk\'s + @agency|@intent|@hide|oswald|mafia|second_gunman|second_shooter|more_than_one|didn\'t_act_alone|not_act_alone|lyndon|johnson|cuba|castro + @kill|shooter|gunman|death$|behind|shot|@hide|bullet|die$ + !oswald_shot|oswald_killed|oswald_assassinated|by_oswald|by_lee_harvey', 'oswald + not_act_alone|didn\'t_act_alone|did_not_shoot|didn\'t_shoot|patsy|scapegoat|innocent|framed'],
  },
  t17: {
    de: ['@alien + @space_crash|leiche|leichen|autopsie|obduk|1947|geborgen + !film$|roman$|kino', 'roswell + @alien|@hide|@fake|wetterballon'],
    en: ['@alien + @space_crash|bodies$|autopsy|1947 + !movie|novel$|film$', 'roswell + @alien|@hide|@fake|weather_balloon|bodies'],
  },
  t18: {
    de: [
      '11_september|elften_september|11_9|9/11|nine_eleven|world_trade_center|zwillingsturm|zwillingsturme|twin_towers|wtc|geb_7|gebaude_7 + sprengung|gesprengt|sprengstoff|sprengladung|sprengsatz|inszen|insider|selbst|@intent|@hide|@fake|mossad|geheimdienst|cia$|wusste|gewusst|inside + !terroristen_planten|al-qaida|al_qaida',
      '11_september|elften_september|11_9|9/11|world_trade_center|zwillingsturm|zwillingsturme|twin_towers|wtc + regierung|bush$|us-regierung|eigene$|eigenen$ + war$|waren$|verubt|steckt|stecken|hat$|haben$ + anschlag|dahinter|verubt|selbst|schuld|verantwortlich|werk$|verursacht',
      'turme$|hochhauser|wolkenkratzer + sprengung|gesprengt|sprengladung|sprengstoff + new_york|2001|world_trade|flugzeug|feuer$|september|kontrolliert|zwilling',
      'kerosin|feuer$ + stahl|stahltrager + schmelz|schmilzt|geschmolzen|turme|sprengung + nicht$|kein$|keinen$|nie$|niemals|unmoglich',
    ],
    en: [
      'september_11|september_11th|11_september|9/11|11th_of_september|twin_towers|world_trade_center|world_trade_centre|wtc|building_7|building_seven + explosives|explosive|demolition|demolish|inside$|staged|blown_up|bombs|@intent|@hide|@fake|mossad|cia$|knew$|let_it_happen + !al-qaeda|al_qaeda',
      'september_11|september_11th|9/11|twin_towers|world_trade_center|wtc + government|bush$|own_government|americans_themselves + did$|behind|carried_out|responsible|involved|attack|blew|job$|themselves|itself',
      'towers$|skyscrapers + controlled_demolition|explosives|demolition|blown_up + new_york|2001|plane|planes|fire$|september|jet_fuel|controlled_demolition|twin',
      'jet_fuel|kerosene + steel|beams + melt|weaken + @never|can\'t|cannot|can_not|couldn\'t|could_not|impossible',
    ],
  },
  t19: {
    de: [
      '@alien|astronauten + pyramide|pyramiden|antik|altertum|vorzeit|gotter$|tempel|steinzeit|nazca|maya$|agypt|stonehenge|menschheit_erschaffen|erschaffen|erschufen|gezuchtet|vorfahren|fruhe_menschen|vor_jahrtausenden|osterinsel + !film$|roman$',
      'pyramide|pyramiden|stonehenge|tempel$ + nicht$|unmoglich|niemals|kein$|nie$ + menschen$|agypter|menschenhand|damalig|werkzeug + bauen$|gebaut|erbaut|errichtet|geschafft|gekonnt|konnen$|konnten$',
    ],
    en: [
      '@alien|astronauts + pyramid|pyramids|ancient|gods$|temple|stone_age|nazca|maya$|mayans|egypt|stonehenge|created_us|created_humans|created_mankind|made_humans|our_ancestors|early_humans|thousands_of_years_ago|easter_island + !movie|novel$',
      'pyramid|pyramids|stonehenge|temples$ + @never|could_not|couldn\'t|impossible|no_way + humans$|human$|egyptian|egyptians|people$|man$|tools + built|build$|made$|constructed|moved|have_done',
    ],
  },
  t20: {
    de: [
      'schwab$|weltwirtschaftsforum|wef|davos + eigentum|enteign|abschaff|abgeschafft|versklav|neustart|umbau|@control|@intent|nichts_besitzen|weltherrschaft|@depopulate + !sprach_uber|sprachen_uber|diskutiert|debattiert',
      'nichts$ + besitz|besitzen$|gehoren$|gehort$|eigentum + glucklich|2030|bald$|@elite|@intent',
      'grosse_umbruch|grosser_umbruch|grossen_umbruch|grosse_neustart|grossen_neustart|grosser_neustart|great_reset',
      'privateigentum|privatbesitz|eigentum$|bargeld + abschaff|abgeschafft|wegnehmen|weggenommen|enteign + @elite|@intent|uns$|wollen$|sollen$|soll$',
    ],
    en: [
      'schwab|world_economic_forum|wef|davos + property|own_nothing|expropriat|abolish|seize|@control|reset|@intent|take_away|@depopulate|world_domination + !spoke_about|talked_about|discussed|debated',
      'own_nothing|owning_nothing|not_own_anything|won\'t_own', 'great_reset',
      'private_property|private_ownership|ownership|our_property|our_homes|our_savings + abolish|abolished|take_away|taken_away|seize|confiscat|end$ + @elite|@intent|they$|us$',
    ],
  },
  t21: {
    de: [
      '@weather + antenne|antennen|radiowelle|radiowellen|frequenz|frequenzen|funkwelle|funkwellen|alaska + ausgelost|auslos|erzeug|verursach|macht$|machen$|gemacht$|kunstlich|@control|waffe|schickt',
      '@weather + militar|militars|usa$|us-militar|amerikaner$|regierung|regierungen|geheimdienst|@elite + *waffe|kunstlich|@control|erzeugt|erzeugen|absicht|ausgelost|auslosen|gezielt|heimlich + !hilfe|hilft|half$|helfen$|geholfen|helfer',
      'haarp + @weather|sturm|gedanken|@control|waffe|@intent|@hide',
      '*wetterwaffe|wetterwaffen|wettermanipulation|erdbebenwaffe|erdbebenmaschine|erdbeben-waffe|wetterkontrolle',
      '@weather + kunstlich|absichtlich|mit_absicht|gezielt|gewollt|inszen + ausgelost|erzeugt|erzeugen|auslosen|gemacht|gesteuert|verursacht|herbeigefuhrt|geschickt|war$|waren$|sind$',
    ],
    en: [
      '@weather + antenna|antennas|antennae|radio_wave|radio_waves|frequency|frequencies|energy_beam|alaska + cause|causes|caused|causing|create|creates|creating|created|trigger|triggers|triggered|make$|makes$|artificial|@control|weapon',
      '@weather + military|usa$|americans$|government|governments|army$|pentagon|@elite + weapon|weapons|artificial|@control|creates|create|created|deliberate|on_purpose|causes|triggers|triggered|modif|making$ + !aid$|help|relief|warn',
      'haarp + @weather|mind$|@control|weapon|@intent|@hide',
      'weather_weapon|weather_weapons|earthquake_weapon|weather_manipulation|weather_modification|earthquake_machine|weather_control',
      '@weather + artificial|artificially|on_purpose|deliberate|deliberately|man-made|engineered|intentional + caused|created|triggered|made$|steered|was$|were$|is$|are$ + !climate_change',
    ],
  },
  t22: {
    de: [
      'simulation|computersimulation|simuliert|simulierte|simulierten + leben$|wir$|welt$|realitat|wirklichkeit|universum|alles$|dasein|existenz + leben$|nur$|echt$|in_einer|ist_eine|simuliert|eigentlich|wahrheit|wirklichkeit|blosse|teil$',
      'welt$|realitat|wirklichkeit|universum|leben$|alles$ + in_einem_computerspiel|ist_ein_computerspiel|nur_ein_computerspiel|computerprogramm|in_einem_videospiel|ist_ein_videospiel|in_der_matrix|programmiert|nicht_echt|nicht_real|figuren_in|spielfiguren',
      'wir$|leben$ + in_der_matrix|in_einer_matrix|spielfiguren|computerspielfiguren|programmcode|figuren_in_einem|in_einem_computerspiel|in_einem_videospiel|in_einem_computer$',
    ],
    en: [
      'simulation|simulated|computer_simulation + living|live$|we$|we\'re|world$|reality|universe|everything|existence|life$ + in_a|is_a|just$|only$|really|inside$|simulated|part_of|probably|not_real',
      'world$|reality|universe|life$|everything|existence + in_a_computer_game|is_a_computer_game|just_a_computer_game|in_a_video_game|is_a_video_game|just_a_video_game|computer_program|in_the_matrix|is_a_program|programmed|isn\'t_real|not_real|computer_code',
      'we$|we\'re|we_are + in_the_matrix|inside_the_matrix|characters_in_a|just_code|lines_of_code|living_inside_a_computer|living_in_a_computer|in_a_computer_game|in_a_video_game',
    ],
  },
  t24: {
    de: ['titanic + versicherung|versicherungsbetrug|vertauscht|verwechselt|olympic|schwesterschiff|@intent|nie_gesunken|nicht_gesunken|gar_nicht|@fake'],
    en: ['titanic + insurance|switched|swapped|olympic|sister_ship|@intent|never_sank|didn\'t_sink|not_the_titanic|@fake|really_the'],
  },
  t26: {
    de: [
      'mittelalter|jahrhunderte|300_jahre|297_jahre|dreihundert_jahre|karl_der_grosse|karl_den_grossen|karolinger + @fake|hinzugedichtet|dazugedichtet|dazugemogelt|nie_gelebt|nie_existiert|nicht_existiert|hinzugefugt|gab_es_gar|gab_es_nicht|gar_nicht_gegeben|nie$',
      'kalender|zeitrechnung|geschichte$ + jahre$|jahrhunderte + @fake|dazugemogelt|eingefugt|hinzugefugt|zu_viel|dazuerfunden',
    ],
    en: [
      'middle_ages|dark_ages|centuries|charlemagne|300_years|297_years|three_hundred_years|three_centuries + @fake|never_lived|never_happened|never_existed|did_not_exist|added|inserted|didn\'t_happen|not_real|wasn\'t_real',
      'calendar|timeline|history$ + years$|centuries + @fake|added|inserted|extra$|phantom|never_happened',
    ],
  },
  t28: {
    de: [
      'planet$|himmelskorper|riesenplanet|dunkler_stern + @hide|unsichtbar + erde$|zusammenstoss|zusammenstossen|kollidier|kollision|weltuntergang|zusammenprall|rammt|rammen|nahert|zukommt|auf_uns_zu|nasa$|regierung',
      'planet$|himmelskorper + zusammenstoss|zusammenstossen|stosst$|prallt|kollidier|kollision|rammt|rammen|rast$|zusammenprall|weltuntergang|auf_uns_zu|auf_die_erde_zu|kurs_auf + erde$|uns$|menschheit|bald$',
      'zwolfte_planet|zwolfter_planet|zwolften_planeten',
    ],
    en: [
      'planet$|celestial_body|dark_star|rogue_planet + @hide|invisible + earth$|collide|collision|doomsday|crash|hit$|approaching|heading|nasa$|government',
      'planet$|celestial_body + collide|collision|crash_into|hit_earth|hits_earth|hit_us|smash|doomsday|heading_for|heading_towards|coming_towards|on_course + earth$|us$|humanity|soon$',
      'twelfth_planet|12th_planet',
    ],
  },
  t29: {
    de: ['fluorid|fluoride|zahnpasta|zahncreme + zirbeldruse|gefugig|dumm$|verdumm|gift$|vergift|drittes_auge|dritte_auge|willen$|willenlos|ruhigstell|ruhig_zu_stellen|betaub|gehirn|@control|@intent|gehorsam|iq$'],
    en: ['fluorid|fluoride|fluoridated|toothpaste + pineal|docile|dumb|poison|third_eye|mind$|minds$|iq|sedate|obedient|stupid|brain|brains|@control|@intent|calm$|passive|lobotom'],
  },
  t30: {
    de: ['kinder$|kindern$|babys|kinderblut|sauglinge|kindes + blut$|kinderblut|verjung|lebenselixier|ewige_jugend|jung_zu_bleiben|jungbrunnen|hormon + trinken$|trinkt$|gewonnen|gewinnen|@rulers|zapfen|abgezapft|satan|opfer|foltern|gefoltert|@elite + !blutspende|spenden|arzt'],
    en: ['children|babies|kids$|child$|child\'s|infants + blood|youth|stay_young|elixir|forever_young + drink|drinks|drinking|harvest|@rulers|satan|drain|drained|torture|sacrifice|@elite + !donat|donor|doctor|test$|pressure'],
  },
  t31: {
    de: ['affenmensch|waldmensch|riesenaffe|affenwesen|affenartig|haariges_wesen|haarige_wesen|behaarte + wald$|walder$|waldern|nordamerika|amerika|usa$|kanada|versteckt|@hide|fussabdruck|fussspuren|fahrten'],
    en: ['ape-man|apeman|ape-like|apelike|giant_ape|hairy_giant|hairy_creature|big_hairy|half_man|half-man|ape_creature|huge_ape + forest|forests|woods$|america|canada|hiding|@hide|footprint|footprints|living'],
  },
  t32: {
    de: ['schottisch|schottland|loch$|loch_ness + monster|saurier|dinosaurier|seeungeheuer|ungeheuer|urzeit|seeschlange|untier'],
    en: ['scottish|scotland|loch$|loch_ness + monster|dinosaur|creature|plesiosaur|serpent|beast|prehistoric'],
  },
  t33: {
    de: ['schneemensch|schneemenschen', 'himalaya|himalaja|tibet|nepal|everest + affenmensch|monster|affenwesen|haariges_wesen|behaart|unbekanntes_wesen|riesenaffe'],
    en: ['abominable_snowman|abominable_snowmen', 'himalaya|himalayas|tibet|nepal|everest + ape$|monster|creature|hairy|apelike|ape-like'],
  },
  t34: {
    de: ['freimaurer|freimaurern|freimaurerei|logenbruder + @ruling|@hide|@intent|@control|unterwander|symbole|satan'],
    en: ['freemason|freemasons|masonic|masons$ + @ruling|@hide|@intent|@control|infiltrat|symbols|satan'],
  },
  t35: {
    de: ['illuminaten + @ruling|@hide|@intent|@control|@world|musik|promis|symbol|zeichen|satan|gibt_es|existier', 'allsehende_auge|allsehendes_auge|auge_auf_der_pyramide|auge_in_der_pyramide + dollar|elite|geheim|pyramide|symbol'],
    en: ['illuminati + @ruling|@hide|@intent|@control|@world|music|celebrit|symbol|sign$|satan|exist|real$', 'all-seeing_eye|all_seeing_eye|eye_on_the_pyramid + dollar|elite|secret|symbol|bill$'],
  },
  t36: {
    de: ['jesuit|jesuiten|jesuitenorden|schwarzer_papst|schwarze_papst + @hide|@ruling|@control|@intent|@kill|in_wahrheit'],
    en: ['jesuit|jesuits|black_pope + @hide|@ruling|@control|@intent|@kill|really'],
  },
  t37: {
    de: ['@alien|graue_wesen|grauen_wesen|graue_manner|grosse_augen + entfuhr|entfuhrt|verschlepp|mitgenommen|holen$|untersuchen_sie|nachts$|experiment|experimente|implantat|untersucht_menschen + !film$|roman$', 'graue_wesen|grauen_wesen|kleine_graue|kleinen_grauen'],
    en: ['@alien|grey_beings|gray_beings|big_eyes + abduct|abducts|abducted|abducting|kidnap|taken_aboard|experiment|experiments|experimenting|implant|probe + !movie|novel$|film$', 'grey_aliens|gray_aliens|little_grey|little_gray|small_grey'],
  },
  t39: {
    de: ['nazi|nazis|hitler|drittes_reich|dritten_reich|dritte_reich|reichsdeutsche|ss$ + flugscheibe|flugscheiben|reichsflugscheibe|ufo|ufos|untertasse|untertassen|ruckseite_des_mondes|auf_dem_mond|auf_den_mond|mondbasis|antarktis|neuschwabenland|wunderwaffe|raumschiff', 'reichsflugscheibe|reichsflugscheiben'],
    en: ['nazi|nazis|hitler|third_reich + flying_saucer|flying_saucers|ufo|ufos|saucer|saucers|moon_base|on_the_moon|to_the_moon|dark_side_of_the_moon|antarctica|antarctic|spaceship|spacecraft'],
  },
  t41: {
    de: ['manner|agenten + schwarzen_anzug|schwarzen_anzugen|in_schwarz$ + @alien|zeugen|einschuchter|schweigen|regierung', 'men_in_black|manner_in_schwarz + gibt_es|@hide|@alien|wirklich|existier|zeugen'],
    en: ['men$|agents + black_suits|black_suit|dark_suits|in_black$ + @alien|witness|witnesses|intimidat|silence|threaten|government', 'men_in_black + real$|exist|@hide|@alien|witness'],
  },
  t42: {
    de: ['@alien + nevada|wuste$|wusten|militarbasis|militarbasen|stutzpunkt|luftwaffenbasis|sperrgebiet|geheime_basis|geheimen_basis|nachgebaut|nachbau|eingelagert|aufbewahrt|lagert$|lagern$|festgehalten|gefangen|unter_verschluss|militar|regierung + !film$|roman$'],
    en: ['@alien + nevada|desert$|military_base|air_force_base|secret_base|reverse-engineer|reverse_engineer|reverse-engineering|hangar|stored|keeps$|keeping|kept$|locked_up|captured|held$|hides|hiding|hidden + !movie|novel$|film$'],
  },
  t43: {
    de: ['bilderberg|bilderberger|bilderberg-konferenz|bilderberg-treffen + @ruling|@hide|@intent|@control|heimlich|bestimmen'],
    en: ['bilderberg|bilderbergers + @ruling|@hide|@intent|@control'],
  },
  t44: {
    de: ['kriegsschiff|zerstorer|marineschiff|marine$|schiff$ + unsichtbar|teleport|teleportiert|verschwand_und|zeitreise|durch_die_zeit|tarnkappe + !film$|roman$'],
    en: ['warship|destroyer|navy|naval|ship$ + invisible|teleport|teleported|time_travel|through_time|vanished_and + !movie|novel$|film$'],
  },
  t47: {
    de: ['mensch|menschen|menschheit|gehirn|gehirne|korper$ + chip$|chips$|maschine|maschinen|cyborg|roboter|ki|kunstliche_intelligenz + verschmelz|einpflanz|implant|ersetzt_werden|abschaff|cyborg|versklav + @elite|@intent|@control|sollen$|soll$|will$|wollen$ + !impf|impfung|spritze|corona'],
    en: ['human|humans|humanity|brain|brains|people$|us$ + chip$|chips$|machine|machines|cyborg|robots|ai|artificial_intelligence + merge|merged|implant|replace|abolish|cyborg|enslave + @elite|@intent|@control|want$|wants$|going_to + !vaccin|jab'],
  },
  t48: {
    de: [
      'corona|coronavirus|corona-virus|covid|covid-19|pandemie|corona-pandemie|plandemie|virus$ + @intent|@fake|gibt_es_nicht|gibt_es_gar|gab_es_nie|gab_es_gar|biowaffe|gezuchtet|kunstlich|entvolker|dezimier|bevolkerungsreduktion|gefugig|entrecht|gates + !gegen_die_pandemie|bekampf|plane_gegen',
      'impf|impfung|impfungen|impfstoff|impfstoffe|geimpfte|spritze|spritzen$|vakzin + chip$|chips$|mikrochip|mikrochips|nanobot|nanobots|@depopulate|toten_will|umbringen|umzubringen|magnetisch|uberwachen|zu_uberwachen|fernsteuer|gefugig|willenlos|hintermann|todesspritze|giftspritze|gift$|versuchskaninchen',
      'impf|impfung|impfungen|impfstoff|impfstoffe|spritze|mrna|mrna-impfung + dna|erbgut|gene$|genetisch|genmaterial + verander|umschreib|umprogrammier|schadig|manipul + !nicht$|kein$|keine$',
      'virus$|coronavirus + freigesetzt|entwichen|gezuchtet|biowaffe|labor$ + @intent|@fake|@hide|gezuchtet|biowaffe',
      'gates$ + chip$|mikrochip|@depopulate|weltbevolkerung|entvolker|@intent|zwangsimpf',
    ],
    en: [
      'corona|coronavirus|covid|covid-19|pandemic|plandemic|virus$ + @intent|@fake|does_not_exist|doesn\'t_exist|never_existed|bioweapon|bio-weapon|man-made|manufactured|depopulat|obedient|take_away_our|gates + !plan_to_fight|against_the_pandemic|fight_the',
      'vaccin|vaccine|vaccines|vaccination|jab$|jabs$|shots$|injection|injections + chip$|chips$|microchip|microchips|nanobot|nanobots|tracking|track_us|@depopulate|kill_us|kill_off|magnetic|remote|obedient|poison|bioweapon|experiment_on|population',
      'vaccin|vaccine|vaccines|vaccination|jab$|jabs$|mrna + dna|genes$|genetic|genome + change|changes|alter|alters|rewrite|rewrites|reprogram|modif|damage + !not$|doesn\'t|don\'t|cannot|can\'t',
      'gates$ + chip$|chips$|microchip|microchips|@depopulate|world_population|@intent|forced_vaccin',
    ],
  },
  t49: {
    de: ['weltreich|zivilisation|imperium|hochkultur|grossreich + schlammflut|@hide|ausgeloscht|geschichtsbucher|aus_der_geschichte|getilgt + schlamm|schlammflut|gebaude|geschichtsbucher|aus_der_geschichte|bauwerke|tatar'],
    en: ['empire|civilization|civilisation + mud_flood|mudflood|erased|@hide|wiped_from|removed_from + mud|history$|history_books|buildings|architecture|tartar|maps$'],
  },
  t50: {
    de: ['pyramide|pyramiden|gizeh + waffe|strahlenwaffe|superwaffe|todesstrahl|kraftwerk|energiequelle|stromerzeug|energiewaffe'],
    en: ['pyramid|pyramids|giza + weapon|death_ray|power_plant|power_station|energy_source|energy_weapon|generator|beam_weapon'],
  },
  t51: {
    de: ['versunkene_stadt|versunkener_kontinent|versunkenen_kontinent|versunkene_insel|versunkene_hochkultur|versunkene_zivilisation|im_meer_versunken|im_meer_versank|untergegangener_kontinent|hochentwickelten_kontinent|kontinent_im_meer|atlantis + hochkultur|zivilisation|wirklich|kontinent|hochentwickelt|uralt|gab_es|existier|ozean|atlantik|@hide'],
    en: ['sunken_city|sunken_continent|sunken_island|lost_continent|sunken_civilization|sunken_civilisation|sank_into_the|beneath_the_sea|atlantis + civilization|civilisation|really|continent|advanced|existed|exists|ocean|atlantic|@hide|real$'],
  },
  t52: {
    de: ['bermuda|bermudadreieck|bermudas + verschwinden|verschwand|verschwunden|verschluckt|spurlos|@alien|fluch|magnet|unerklarlich|ubernaturlich'],
    en: ['bermuda + vanish|vanished|vanishes|disappear|disappears|disappeared|swallow|@alien|curse|cursed|magnetic|unexplained|supernatural|portal'],
  },
  t53: {
    de: ['karte$|karten$|landkarte|weltkarte|seekarte + antarktis|sudpol + alte$|alten$|uralt|osmanisch|eisfrei|ohne_eis|jahrhundert|entdeck|@alien'],
    en: ['map$|maps$|chart$ + antarctica|antarctic|south_pole + old$|ancient|ottoman|ice-free|without_ice|century|before_it_was|@alien'],
  },
  t54: {
    de: ['templer|tempelritter|templerorden|templern + schatz|gral|@hide|@ruling|@intent|bundeslade|uberlebt|existier|bis_heute'],
    en: ['templar|templars|knights_templar + treasure|grail|@hide|@ruling|@intent|ark$|survived|exist|to_this_day|still$'],
  },
  t55: {
    de: ['explosion|explodiert|explodierte|einschlag|tunguska + sibirien|taiga|tunguska|1908 + tesla|@alien|antimaterie|schwarzes_loch|todesstrahl|waffe|@hide'],
    en: ['explosion|exploded|blast|tunguska + siberia|taiga|tunguska|1908 + tesla|@alien|antimatter|black_hole|death_ray|weapon|@hide'],
  },
  t56: {
    de: ['polsprung|polverschiebung|polumkehr|erdkruste|erdachse|pole$|magnetpole + weltuntergang|katastroph|kippen$|kippt$|verrutsch|plotzlich|auslosch|uberflut|apokalypse|zivilisation|schlagartig|umkippen|untergang'],
    en: ['pole_shift|earth\'s_axis|earth\'s_crust|poles$|magnetic_poles|pole_reversal + doomsday|catastroph|flip$|suddenly|sudden|wipe|destroy|apocalypse|civilization|civilisation|overnight|end_of_the_world|disaster|slip|cataclysm'],
  },
  t60: {
    de: ['shakespeare|shakespeares + anderer$|anderen$|jemand_anderes|jemand_anders|pseudonym|strohmann|nicht_selbst|nicht_von_ihm|nie_geschrieben|nicht_geschrieben|nie_existiert|wahre_autor|wahrer_autor|gar_nicht|@fake'],
    en: ['shakespeare|shakespeare\'s + someone_else|somebody_else|another_man|pseudonym|front_man|frontman|didn\'t_write|did_not_write|never_wrote|never_existed|real_author|true_author|wasn\'t_written|not_written_by|really_wrote|ghostwriter'],
  },
  t61: {
    de: [
      'internet|netz$|online|web$|social_media|soziale_medien|sozialen_medien|kommentare|kommentarspalten|beitrage + bots|bot|ki|kunstliche_intelligenz|maschinen|computer_geschrieben|roboter + alles$|fast_nur|fast_alle|fast_alles|nur_noch|tot$|meisten|kaum_noch|mehrheit|grossteil|echte_menschen|echten_menschen|grosstenteils|uberwiegend',
      'internet$ + tot$|gestorben|langst_tot',
    ],
    en: [
      'internet|web$|online|social_media|comments$|posts$|accounts + bots|bot|ai|ai-generated|artificial_intelligence|machines|robots|real_humans|real_people + dead$|most$|mostly|almost_all|almost_everything|only$|hardly|nobody|no_one|real_people|real_humans|majority|nearly_all|few_humans',
      'internet$ + is_dead|died|already_dead|long_dead',
    ],
  },
  t62: {
    de: ['cern|teilchenbeschleuniger|genf + portal|tor_zur|tore_zu|andere_dimension|anderen_dimension|andere_dimensionen|damon|damonen|holle$|satan|paralleluniversum|zeitlinie|weltuntergang|verschlingt'],
    en: ['cern|collider|particle_accelerator + portal|gate$|gateway|another_dimension|other_dimensions|demon|demons|hell$|satan|parallel_universe|timeline|end_of_the_world|swallow'],
  },
  t64: {
    de: ['agenda_2030|agenda_21|un-agenda|vereinten_nationen|vereinte_nationen|uno$|nachhaltigkeitsziele + weltregierung|enteign|@control|versklav|unterjoch|diktatur|entmundig|@depopulate|abschaff|vorwand|tarnung|@hide'],
    en: ['agenda_2030|agenda_21|un_agenda|united_nations|sustainable_development_goals + world_government|abolish|@control|enslave|dictatorship|@depopulate|pretext|cover_for|take_away|tyranny|@hide|front_for'],
  },
  t66: {
    de: ['satellit|flugobjekt|objekt + erdumlaufbahn|umlaufbahn|kreist|orbit|satellit + ausserirdisch|ausserirdischer|ausserirdischen|alien|aliens|13000|13_000|jahrtausende|uralter|uralt'],
    en: ['satellite|object + orbit|orbits|orbiting|circling|satellite + alien|aliens|extraterrestrial|13000|13_000|thousands_of_years|ancient'],
  },
  t67: {
    de: ['kosmonaut|kosmonauten|sowjets|sowjetunion|sowjetisch|russen + weltall|all$|gagarin|kosmonaut|kosmonauten|raumkapsel + @hide|vor_gagarin|verloren|im_all_gestorben|tote_kosmonauten|umgekommen'],
    en: ['cosmonaut|cosmonauts|soviets|soviet_union|soviet|russians + space$|gagarin|cosmonaut|cosmonauts|orbit + @hide|before_gagarin|lost$|died_in_space|dead_cosmonauts|left_to_die|perished'],
  },
  t68: {
    de: ['insekten|kafer|grillen$|wurmer|mehlwurmer|maden|ungeziefer|kaferlarven|insektenmehl + essen$|fressen|lebensmittel|brot$|mehl$|fleisch|nahrung|teller|insektenmehl|ernahr + mussen$|gezwungen|zwingen|zwingt|zwang|untergejubelt|untergemischt|unterjubel|@intent|@hide|@elite|wef|wollen_uns|will_uns|sollen_wir|wir_sollen|statt_fleisch_nur + !vogel|hamster|huhner|schadlinge|igel'],
    en: ['insects|bugs$|crickets|mealworms|worms$|maggots|beetles + eat$|eating|food|bread|flour|meat|diet|feed_us + force|forced|forcing|make_us|making_us|have_to|must$|@intent|@hide|@elite|wef|want_us|slipping|sneak|will_be_eating + !birds|chickens|fish$|pests|frogs'],
  },
  t70: {
    de: ['medbed|medbett|medbetten|wunderbett|quantenbett|heilbett|bett$|betten$|liege$|liegen$|kapsel + heil|heilt$|heilen$|geheilt|nachwachsen|verjungt + jede$|alle$|@hide|krebs|quanten|krankheiten|gliedmassen'],
    en: ['medbed|med_bed|bed$|beds$|pod$|pods$|chamber + heal|heals|cure|cures|regrow|regenerate + any$|every$|all$|@hide|cancer|quantum|diseases|limbs'],
  },
  t71: {
    de: ['pearl_harbor|roosevelt + wusste|wussten|gewusst|vorgewarnt|vorher$|im_voraus|zugelassen|absichtlich|@intent|@hide|provoziert|geopfert'],
    en: ['pearl_harbor|roosevelt + knew$|known|advance|beforehand|let_it_happen|allowed|forewarned|@intent|@hide|provoked|sacrificed'],
  },
  t74: {
    de: [
      '15-minuten|15_minuten|funfzehn-minuten|funfzehn_minuten|viertelstunden-stadt|viertelstundenstadt|15-minuten-stadt|15-minuten-stadte + einsperr|eingesperrt|gefangnis|uberwach|verlassen|@control|@intent|ghetto|freiluft|lockdown|zone$|zonen$|kafig',
      'stadt$|stadte$|viertel$|bezirk|zone$|zonen$|wohnviertel|stadtteil + nicht_mehr_verlassen|nicht_verlassen|verlassen_durfen|sperren$|genehmigung|einsperren|eingesperrt|nur_noch_mit_erlaubnis|passierschein + klima|klimaschutz|auto|autos|minuten|zone$|burger|menschen|uns$|wir$|bald$',
    ],
    en: [
      '15-minute|15_minute|fifteen-minute|fifteen_minute + prison|lockdown|lock_us|locked|zone$|zones$|trap|trapped|@control|@intent|ghetto|permit|surveil|cage|can\'t_leave|open-air',
      'city|cities|neighborhood|neighbourhood|zone$|zones$|district + allowed_to_leave|permit_to_leave|permission_to_leave|locked_in|lock_us|confine|not_leave|can\'t_leave|from_leaving|stop_us_leaving + climate|car$|cars$|minute|minutes|zone$|citizen|people$|us$|they$',
    ],
  },
  t75: {
    de: ['schulden|kredite + erlass|erlassen|geloscht|gestrichen|getilgt + alle$|aller$|allen$|weltweit + @hide|gesetz|weltweit|@elite|bald$|neues_finanzsystem|goldstandard|quanten'],
    en: ['debt|debts|loans + forgiven|erased|cancelled|canceled|wiped + all$|everyone|everyone\'s|worldwide + @hide|law$|worldwide|@elite|soon$|new_financial|gold_standard|quantum'],
  },
  t76: {
    de: ['wasser|wassers + gedachtnis|erinnert|erinnern|sich_merken|merkt_sich|merken$|speichert|speichern$|informationen|information|verdunnt + !warme|kalte|energie|fluss|see$|wasserstand|bad$|warm$|urlaub|kindheit|trinken|glas$|durst', 'homoopathie|homoopathisch|globuli + wirkt$|wirken$|hilft$|helfen$|heilt$|heilen$|besser$|wasser|erinner|information'],
    en: ['water$ + has_a_memory|has_memory|remembers|remember$|stores_information|store_information|stores$|holds_information|holds_a_memory|carries_information|memory_of|retains + !drink|river|lake$|bottle|to_water', 'homeopathy|homeopathic|homoeopathy + works$|work$|heals|cures|cure$|better$|water|memory|effective'],
  },
  t77: {
    de: ['seele|seelen|erde$|planet$ + gefangen|gefangnis|gefangnisplanet|falle$|gefangene + wiedergeb|reinkarn|erde$|planet$|archonten|licht$|tod$|seele|seelen + seele|seelen|gefangnis|wiedergeb|menschheit'],
    en: ['soul|souls|earth$|planet$ + trapped|prison|trap$|prisoners|farm$ + reincarnat|earth$|planet$|archon|light$|death$|soul|souls + soul|souls|prison|reincarnat|humanity'],
  },
  t78: {
    de: ['seele|seelen|manche_menschen|einige_menschen|sternensaat|sternenkinder|sternenkind + von_anderen_sternen|von_einem_anderen_stern|anderen_sternen|anderen_planeten|andere_planeten|sternensaat|sternensystem|mission|aufstieg'],
    en: ['soul|souls|some_people|some_humans|some_of_us|star_children|starseed + from_another_star|from_other_stars|other_stars|from_another_planet|other_planets|another_star|star_system|starseed|mission'],
  },
};
