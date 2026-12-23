import type { Language } from '../types';

/**
 * How people put a narrative into words without naming it. One line is one way to say it: every group between " + "
 * has to occur, in any order. "|" separates alternatives. A word matches from its start ("austausch" also finds
 * "ausgetauscht" only if it is listed), "*" matches inside a word, and "_" is a space. Text is compared in lower case
 * and without accents or umlauts.
 *
 * A match says that a sentence resembles the narrative. It says nothing about whether the sentence is true.
 * `claimSentences.test.ts` measures the hits and the false hits.
 */
type Patterns = Partial<Record<Language, readonly string[]>>;

export const CLAIM_PATTERNS: Readonly<Record<string, Patterns>> = {
  t2: {
    de: ['*flugzeug|flieger|jets|piloten|airline + *gift|chemikalie|chemie|spruh|verspruh|gespruht|bespruh|aluminium|barium', 'streifen|himmel + *gift|chemikalie|chemie|spruh|verspruh|gespruht|bespruh|aluminium|barium|kunstlich|menschengemacht|geoengineering', 'kondensstreifen|chemtrail', 'flugzeug|flieger|himmel + wetter|klima|sonne + manipul|verdunkel|beeinfluss|steuer'],
    en: ['plane|aircraft|jet|airliner|airline|pilot + spray|chemical|poison|toxic|aluminum|aluminium|barium', 'trail|sky|skies + spray|chemical|poison|toxic|aluminum|aluminium|barium|artificial', 'contrail|chemtrail', 'plane|jet|sky + weather|climate|sun + manipulat|dimming|block|geoengineer'],
  },
  t3: {
    de: ['echsenmensch|reptilienmensch|gestaltwandler|reptiloid|echsenwesen|echsenrasse', 'reptil|echse + politiker|regier|elite|konig|herrsch|welt|prominent|menschengestalt|verkleid|kanzler|prasident|getarnt', 'menschen|politiker|konig|prominent + verwandeln + echse|reptil|schlange'],
    en: ['lizard_people|lizardmen|lizard_men|shape-shift|shapeshift|shape_shift|reptilian', 'lizard|reptile + politician|govern|elite|royal|rule|world|president|celebrit|disguise|human_form|queen|king'],
  },
  t4: {
    de: ['mondlandung|apollo + *studio|gefalscht|falsch|nie|inszen|gestellt|luge|gelogen|gedreht|hollywood|fake|schwindel|betrug|gefilmt|erfunden|kubrick', 'mond + mensch|astronaut|amerikaner|usa|nasa|niemand + nie|niemals|kein|niemand|gelogen|gefalscht|studio|*fahne', 'flagge|fahne|schatten|sterne + mond + weht|wehte|flattert|falsch|fehlen'],
    en: ['moon_landing|moon_landings|lunar_landing|apollo + studio|fake|faked|staged|never|hoax|film|hollywood|lie|lied|invented|kubrick|set', 'moon + walk|land|astronaut|men|man|been|went|humans|americans|nasa|nobody + never|nobody|no_one|fake|faked|staged|studio|lied|lie', 'flag|shadows|stars + moon + waving|waved|wrong|missing'],
  },
  t5: {
    de: ['weltregierung|weltherrschaft|eine-welt-regierung|weltordnung', 'geheim|verborgen|elite|hintergrund|schattenregierung|drahtzieher|hintermanner|strippenzieher + welt|regierungen|lander|staaten|politik + regier|beherrsch|kontroll|lenk|steuer|bestimm|faden|marionette|herrscht|unterwerf|versklav|ziehen', 'wenige|handvoll|kleine_gruppe|familien|reichsten + welt|alle_lander|alle_staaten + regier|beherrsch|kontroll|lenk|steuer|bestimm|faden|marionette|herrscht'],
    en: ['world_government|world_domination|global_government|one-world|world_order', 'secret|hidden|elite|shadow|behind_the_scenes|puppet + world|every_country|all_countries|governments|politicians|nations + rule|control|run|govern|enslave|pull', 'handful|few_people|few_families|small_group + world|every_country|all_countries|governments + rule|control|run|govern'],
  },
  t6: {
    de: ['5g|mobilfunk|*handymast|sendemast|funkmast|mobilfunkmast|handystrahlung + gedanken|gehirn|gehirnwasche|willen|steuer|lenk|uberwach|corona|covid|virus|pandemie|manipul|gefugig'],
    en: ['5g|phone_mast|cell_tower|phone_tower|cell_phone_tower|mobile_mast|cellphone_tower|mobile_network + mind|thought|brain|control|covid|corona|virus|pandemic|surveil|spy|manipulat'],
  },
  t7: {
    de: ['trump + kinderschander|satan|tiefen_staat|deep_state|geheim|padophil|kinderhandel|krieg_gegen|retter|rettet', 'tiefer_staat|tiefen_staat|deep_state|schattenstaat', 'elite|politiker|promi + satan|satanist|padophil|kinderhandel'],
    en: ['trump + pedophile|paedophile|satan|deep_state|secret|trafficking|saving_children|saves', 'deep_state|the_storm_is_coming', 'elite|politician|democrat|celebrit + satan|pedophile|paedophile|child_trafficking'],
  },
  t9: {
    de: ['umvolkung|bevolkerungsaustausch|umvolken', 'bevolkerung|volk|deutsche|deutschen|europaer|weiss|einheimische|inlander|abendland + ausgetauscht|austausch|tauschen|ersetz|ersetzt|verdrang|umvolk|ausgeloscht|ausrott|abgeschafft|abschaffen + migrant|einwander|zuwander|fluchtling|muslim|auslander|fremde|asyl|afrikaner|plan|geplant|gezielt|absicht|soll|sollen|will|wollen|politik|regierung', 'migrant|einwander|zuwander|fluchtling|muslim|auslander|fremde|asyl|afrikaner + ausgetauscht|austausch|tauschen|ersetz|ersetzt|verdrang|umvolk|abgeschafft|ausgeloscht|ausrott|minderheit + bevolkerung|volk|deutsche|deutschen|europaer|weiss|einheimische|inlander|abendland|uns|geburtenrate|gezielt|geplant'],
    en: ['white|whites|native|population|european|our_people|locals + replace|replacing|replacement|outbreed|swap|wipe_out|minority_in + immigra|migra|muslim|refugee|foreigner|on_purpose|deliberate|plan|elite|government', 'white_genocide'],
  },
  t10: {
    de: ['erde|erdinner|erdkugel|planet + hohl|hohlraum', 'innen|innere|inneren|erdinner|unter_der_erde + erde|erdinner + leben|lebt|zivilisation|bewohn|volk|welt|wesen|eingang'],
    en: ['earth|planet + hollow', 'inside|beneath|interior|inner + earth + living|lives|live|civilization|civilisation|people|world|beings|entrance'],
  },
  t11: { de: ['komet|asteroid + eiszeit|hochkultur|zivilisation'], en: ['comet|asteroid + ice_age|lost_civilization|civilization|civilisation'] },
  t12: { de: ['sonne|sterne|universum|weltall + elektrisch|strom|plasma'], en: ['sun|stars|universe|cosmos + electric|plasma'] },
  t13: { de: ['truman + ufo|ausserirdisch|geheimkomitee|geheimgruppe', 'geheim + komitee|gruppe|ausschuss + ufo|ausserirdisch|alien'], en: ['truman + ufo|alien|secret_committee|secret_group', 'secret + committee|group + ufo|alien|extraterrestrial'] },
  t14: { de: ['hologramm + himmel|messias|gott|invasion|ausserirdisch|religion'], en: ['hologram + sky|messiah|god|invasion|alien|religion'] },
  t15: { de: ['fernwahrnehm|hellseh + cia|geheimdienst|militar|spion'], en: ['psychic|remote_viewer|clairvoyan + cia|spy|spies|military|army'] },
  t16: {
    de: ['kennedy|jfk + *schoss|ermord|mord|morder|attentat|getotet|umgebracht|geheimdienst|cia|oswald|mafia|hinter|umbringen|schutze|schutzen'],
    en: ['kennedy|jfk + shot|shoot|kill|murder|assassin|cia|oswald|secret_service|mafia|second_gunman|behind'],
  },
  t17: {
    de: ['ausserirdisch|ufo|alien|raumschiff|untertasse + absturz|abgesturzt|absturzte|bruchlandung|geborgen|wrack|gecrasht|trummer|1947|leichen', 'roswell'],
    en: ['alien|ufo|extraterrestrial|flying_saucer|spaceship|spacecraft + crash|recovered|wreck|debris|1947|bodies', 'roswell'],
  },
  t18: {
    de: ['11_september|11_9|9/11|nine_eleven|world_trade_center|zwillingsturm|twin_towers|wtc + gesprengt|sprengung|sprengstoff|sprengladung|regierung|geheimdienst|cia|bush|inszen|insider|selbst|geplant|vorwand|mossad', 'turme|hochhaus|geb_7|gebaude_7 + gesprengt|sprengung|sprengladung + september|new_york|2001|world_trade'],
    en: ['september_11|september_11th|11_september|9/11|11th_of_september|twin_towers|world_trade_center|wtc|building_7 + explosive|demolition|demolish|government|cia|bush|inside|staged|blown_up|bomb|planned|pretext|mossad', 'towers + controlled|explosives|demolition'],
  },
  t19: {
    de: ['ausserirdisch|alien|astronauten|besucher_aus_dem_all|sternen + pyramide|antik|altertum|vorzeit|gotter|tempel|steinzeit|menschheit_erschaffen|nazca|maya|agypt', 'pyramide + menschen|agypter + nicht_gebaut|unmoglich|nicht_bauen|niemals'],
    en: ['alien|extraterrestrial|astronaut|visitors_from_space + pyramid|ancient|gods|temple|stone_age|created_humans|nazca|maya|egypt', 'pyramid + human|egyptian + could_not|impossible|never'],
  },
  t20: {
    de: ['schwab|weltwirtschaftsforum|wef|davos + *eigentum|enteign|besitz|abschaff|versklav|neustart|umbau|kontroll', 'nichts + besitz|gehor|eigentum + glucklich|2030|zukunft', 'grosse_umbruch|grosser_umbruch|grossen_umbruch|grosse_neustart|grossen_neustart|grosser_neustart', 'privateigentum|privatbesitz + abschaff|abgeschafft|verboten|verbieten'],
    en: ['schwab|world_economic_forum|wef|davos + property|own|expropriat|abolish|seize|enslave|reset|control', 'own_nothing', 'great_reset', 'private_property|private_ownership + abolish|banned|ban|end'],
  },
  t21: {
    de: ['antenne|radiowelle|frequenz|funkwelle|militar|alaska|strahlen|usa|amerikaner|regierung + wetter|erdbeben|unwetter|sturm|hurrikan|flut|tsunami|durre + *waffe|manipul|kontroll|auslos|ausgelost|kunstlich|erzeug|steuer|machen|macht', 'wetterwaffe|wettermanipulation|erdbebenwaffe', 'erdbeben|hurrikan|tsunami|flut|unwetter + kunstlich|menschengemacht|absichtlich'],
    en: ['antenna|radio_wave|frequenc|military|alaska|government|beam + weather|earthquake|hurricane|storm|tsunami|flood|drought + weapon|control|cause|create|manipulat|trigger|steer|engineer|artificial|modif', 'weather_weapon|earthquake_weapon|weather_manipulation', 'earthquake|hurricane|tsunami|flood + artificial|man-made|on_purpose|deliberate'],
  },
  t22: {
    de: ['leb|welt|realitat|wirklichkeit|universum|alles|dasein + simulation|computersimulation|simuliert|computerspiel|computerprogramm|videospiel|programmiert|matrix'],
    en: ['living|live|world|reality|universe|existence|everything + simulation|simulated|computer_game|video_game|computer_program|the_matrix'],
  },
  t24: { de: ['titanic + *versicherung|betrug|betrug|vertauscht|absichtlich|olympic'], en: ['titanic + insurance|fraud|switch|swap|deliberate|on_purpose|olympic'] },
  t26: {
    de: ['mittelalter|jahrhundert|jahre|karl_der_grosse|karl_den_grossen|jahrhunderte + *erfunden|nie_gegeben|nicht_gegeben|gar_nicht|hinzugedichtet|gefalscht|nie_stattgefunden|frei_erfunden|dazugemogelt + mittelalter|jahrhundert|jahrhunderte|karl|300|kalender|geschichte'],
    en: ['middle_ages|centuries|charlemagne|300_years|three_hundred_years + invented|made_up|never_happened|never_existed|did_not_exist|didn\'t_exist|didn\'t_happen|fabricat|fake|added'],
  },
  t28: {
    de: ['planet|himmelskorper + unbekannt|verborgen|geheim|unsichtbar|zusammenstoss|zusammenstossen|kollidier|weltuntergang|zusammenprall|rammt|ausloscht|verheimlicht|zwolfte|kommt_auf_uns_zu', 'nasa + planet + verschweig|verheimlich'],
    en: ['planet + hidden|secret|unknown|rogue|collide|collision|doomsday|crash_into|hit_earth|hits_earth|twelfth|approaching|wipe_out', 'nasa + planet + hiding|covering_up|conceal'],
  },
  t29: {
    de: ['fluorid|zahnpasta + zirbeldruse|gehirn|gefugig|dumm|*gift|drittes_auge|dritte_auge|willen|verdumm|ruhigstell|betaub'],
    en: ['fluorid|toothpaste + pineal|brain|docile|dumb|poison|third_eye|mind|iq|sedate|obedient|stupid'],
  },
  t30: {
    de: ['kinder|kindern|babys|kinderblut + *blut|verjung|lebenselixier|jung_zu_bleiben|ewige_jugend + trink|gewinn|elite|promi|star|hollywood|politiker|reich|zapf|satan'],
    en: ['children|babies|kids|child + blood|youth|young|elixir + drink|harvest|elite|celebrit|hollywood|politician|rich|satan|drain'],
  },
  t31: { de: ['affenmensch|waldmensch|riesenaffe + wald|walder|nordamerika|amerika|usa'], en: ['ape-man|apeman|ape-like|giant_ape|hairy_giant + forest|woods|america'] },
  t32: { de: ['schottisch|schottland + see + monster|saurier|dinosaurier|seeungeheuer|ungeheuer'], en: ['scottish|scotland + lake|loch + monster|dinosaur|creature|plesiosaur'] },
  t33: { de: ['schneemensch', 'himalaya|himalaja + affenmensch|monster|wesen'], en: ['abominable_snowman', 'himalaya + ape|monster|creature'] },
  t34: { de: ['freimaurer'], en: ['freemason|masonic'] },
  t35: { de: ['illuminat'], en: ['illuminati'] },
  t36: { de: ['jesuit + geheim|welt|macht|steuer|kontroll|papst|verschwor'], en: ['jesuit + secret|world|power|control|pope|conspir'] },
  t37: { de: ['ausserirdisch|alien|graue_wesen + entfuhr'], en: ['alien|extraterrestrial|grey|gray + abduct|kidnap'] },
  t39: { de: ['nazi|hitler|drittes_reich|dritten_reich + flugscheibe|ufo|untertasse|mond|antarktis'], en: ['nazi|hitler|third_reich + flying_saucer|ufo|saucer|moon|antarctica'] },
  t41: { de: ['manner_in_schwarz|manner_in_schwarzen'], en: ['men_in_black|men_in_dark_suits'] },
  t42: {
    de: ['ausserirdisch|alien|ufo|untertasse|raumschiff + nevada|wuste|militarbasis|stutzpunkt|luftwaffenbasis|sperrgebiet|versteck|geheime_basis|lager|nachgebaut|untersuch'],
    en: ['alien|ufo|extraterrestrial|flying_saucer|spacecraft|spaceship + nevada|desert|military_base|air_force_base|secret_base|reverse-engineer|reverse_engineer|hangar|hides|hiding|stored'],
  },
  t43: { de: ['bilderberg'], en: ['bilderberg'] },
  t44: { de: ['kriegsschiff|zerstorer|marineschiff|schiff + unsichtbar|teleport'], en: ['warship|destroyer|navy|ship + invisible|teleport'] },
  t47: { de: ['mensch|menschen|gehirn + chip|maschine|cyborg + verschmelz|einpflanz|implant|ersetz|kontroll'], en: ['human|people|brain + chip|machine|cyborg + merge|implant|replace|control'] },
  t48: {
    de: ['corona|coronavirus|covid|pandemie + geplant|plan|erfunden|inszen|gates|chip|entvolker|bevolkerungsreduktion|absicht|labor|vorwand|luge|schwindel|dezimier|unfruchtbar|gibt_es_nicht|gibt_es_gar_nicht|fake|verseuch|umbring|toten|kontroll|gezuchtet|pharma', 'impfung|impfstoff|impfen|geimpft + chip|gates|entvolker|bevolkerungsreduktion|dezimier|unfruchtbar|umbring|toten|kontroll|genetisch|dna|erbgut'],
    en: ['corona|covid|pandemic + planned|plan|invented|staged|gates|microchip|chip|depopulat|on_purpose|deliberate|lab|pretext|lie|hoax|sterili|does_not_exist|doesn\'t_exist|fake|control|bioweapon|pharma', 'vaccin|jab + microchip|chip|gates|depopulat|sterili|infertil|kill|control|dna|genes'],
  },
  t49: { de: ['weltreich|zivilisation|imperium + schlammflut|vertuscht|verschwiegen|ausgeloscht'], en: ['empire|civilization|civilisation + mud_flood|erased|covered_up|hidden_from_history'] },
  t50: { de: ['pyramide + *waffe|*strahl|kraftwerk'], en: ['pyramid + weapon|beam|death_ray|power_plant'] },
  t51: { de: ['versunken + stadt|insel|kontinent|zivilisation|hochkultur'], en: ['sunken|lost + city|island|continent + civilization|civilisation|ocean|sea|advanced'] },
  t52: { de: ['bermuda + *verschw|schiff|flugzeug|dreieck'], en: ['bermuda + vanish|disappear|ship|plane|triangle'] },
  t53: { de: ['*karte + antarktis|antarktika + alt|osmanisch|eisfrei|jahrhundert'], en: ['map + antarctica + old|ancient|ottoman|ice-free|century'] },
  t54: { de: ['templer|tempelritter'], en: ['templar'] },
  t55: { de: ['explosion|explodiert + sibirien|taiga'], en: ['explosion|exploded|blast + siberia|taiga'] },
  t56: { de: ['polsprung|erdachse', 'pole + kippen|umkehr|verschieb|katastrophe'], en: ['pole_shift|earth\'s_axis', 'poles + flip|shift|reverse|catastroph'] },
  t60: { de: ['shakespeare + nicht|nie|anderer|jemand|verfasser|pseudonym|geschrieben'], en: ['shakespeare + not|never|someone|really_wrote|real_author|pseudonym'] },
  t61: {
    de: ['internet|netz|online|web|social_media|soziale_medien|sozialen_medien + bots|bot|ki|kunstliche|maschinen|computer_geschrieben + alles|fast|nur|tot|meist|kaum|mehrheit|menschen'],
    en: ['internet|web|online|social_media + bots|bot|ai|artificial|machines + dead|most|all|only|everything|almost|hardly|nobody|real_people'],
  },
  t62: { de: ['cern|teilchenbeschleuniger + portal|tor|dimension|damon|holle|schwarzes_loch'], en: ['cern|collider + portal|gate|dimension|demon|hell|black_hole'] },
  t64: { de: ['agenda_2030|agenda_21'], en: ['agenda_2030|agenda_21'] },
  t66: { de: ['satellit + ausserirdisch|alien|jahre_alt|uralt'], en: ['satellite + alien|extraterrestrial|years_old|ancient'] },
  t67: { de: ['kosmonaut + verschwiegen|verloren|vertuscht|tot|gestorben|vor_gagarin'], en: ['cosmonaut + lost|secret|covered_up|died|dead|before_gagarin'] },
  t68: {
    de: ['insekten|kafer|grillen|wurmer|mehlwurmer|maden|ungeziefer + essen|fressen|lebensmittel|brot|mehl|fleisch|nahrung|teller + sollen|mussen|zwing|zwang|heimlich|wef|untergemischt|versteckt|eu|elite|statt'],
    en: ['insects|bugs|crickets|mealworms|worms + eat|food|bread|flour|meat|diet + force|forcing|make_us|have_to|must|secretly|wef|hidden|elite|instead|eu'],
  },
  t70: { de: ['bett|liege + heil + alle|jede|geheim|krankheit|krebs|quanten'], en: ['bed + heal|cure + any|every|all|secret|disease|cancer|quantum'] },
  t71: { de: ['pearl_harbor', 'roosevelt + japan|angriff + wusste|gewusst|vorher'], en: ['pearl_harbor', 'roosevelt + japan|attack + knew|known|advance'] },
  t74: {
    de: ['15-minuten|15_minuten|funfzehn-minuten|funfzehn_minuten|viertelstunden-stadt|viertelstundenstadt + stadt|stadte|viertel|einsperr|eingesperrt|gefangnis|uberwach|verlassen', 'stadt|stadte|viertel|bezirk|zone + nicht_mehr_verlassen|nicht_verlassen|genehmigung|einsperr|eingesperrt + klima|auto|minuten|zone|burger'],
    en: ['15-minute|15_minute|fifteen-minute|fifteen_minute + city|cities|neighborhood|neighbourhood|prison|lockdown|zone|trap', 'city|cities|neighborhood|neighbourhood|zone|district + not_be_allowed_to_leave|not_allowed_to_leave|permit_to_leave|locked_in|lock_us + climate|car|minute|zone|citizen'],
  },
  t75: { de: ['schulden + erlass|geloscht|gestrichen + alle|geheim|weltweit|gesetz'], en: ['debt + forgiven|erased|cancelled|canceled + all|secret|worldwide|law'] },
  t76: {
    de: ['wasser + gedachtnis|erinner|merkt_sich|speichert_informationen|speichert_information|informationen_speichern', 'homoopath|globuli + wirk|wasser|erinner|information|heil'],
    en: ['water + remember|memory|stores_information|store_information + water|dissolved|homeopath|has|molecule', 'homeopath + work|water|memory|cure|heal'],
  },
  t77: { de: ['seele|seelen + gefangen|gefangnis|falle|wiedergeburt'], en: ['soul|souls + trapped|prison|trap|reincarnat'] },
  t78: { de: ['seele|ich|wir|menschen + von_anderen_sternen|von_einem_anderen_stern|andere_planeten'], en: ['soul|i|we|people + from_another_star|from_other_stars|from_another_planet'] },
};
