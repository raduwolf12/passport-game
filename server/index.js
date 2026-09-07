'use strict'
const { definePlugin } = require('trek-plugin-sdk')

function safeJson(status, obj) {
  try { return { status, headers: { 'content-type': 'application/json' }, body: JSON.stringify(obj) } }
  catch (e) { return { status: 500, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ error: String(e) }) } }
}
async function tryAttempt(fn) {
  try { return await fn() } catch (e) { return { error: e?.message || String(e) } }
}

// ── Country metadata ──────────────────────────────────────────────────────────
const CONTINENTS = {
  AF: 'Africa', NA: 'North America', OC: 'Oceania', AN: 'Antarctica',
  AS: 'Asia', EU: 'Europe', SA: 'South America',
}

// ISO-3166 alpha-2 → { continent, name }
const COUNTRY_DATA = {
  AD:{n:'Andorra',c:'EU'},AE:{n:'UAE',c:'AS'},AF:{n:'Afghanistan',c:'AS'},AG:{n:'Antigua & Barbuda',c:'NA'},
  AL:{n:'Albania',c:'EU'},AM:{n:'Armenia',c:'AS'},AO:{n:'Angola',c:'AF'},AR:{n:'Argentina',c:'SA'},
  AT:{n:'Austria',c:'EU'},AU:{n:'Australia',c:'OC'},AZ:{n:'Azerbaijan',c:'AS'},
  BA:{n:'Bosnia',c:'EU'},BB:{n:'Barbados',c:'NA'},BD:{n:'Bangladesh',c:'AS'},BE:{n:'Belgium',c:'EU'},
  BF:{n:'Burkina Faso',c:'AF'},BG:{n:'Bulgaria',c:'EU'},BH:{n:'Bahrain',c:'AS'},BI:{n:'Burundi',c:'AF'},
  BJ:{n:'Benin',c:'AF'},BN:{n:'Brunei',c:'AS'},BO:{n:'Bolivia',c:'SA'},BR:{n:'Brazil',c:'SA'},
  BS:{n:'Bahamas',c:'NA'},BT:{n:'Bhutan',c:'AS'},BW:{n:'Botswana',c:'AF'},BY:{n:'Belarus',c:'EU'},
  BZ:{n:'Belize',c:'NA'},CA:{n:'Canada',c:'NA'},CD:{n:'DR Congo',c:'AF'},CF:{n:'CAR',c:'AF'},
  CG:{n:'Congo',c:'AF'},CH:{n:'Switzerland',c:'EU'},CI:{n:"Côte d'Ivoire",c:'AF'},CL:{n:'Chile',c:'SA'},
  CM:{n:'Cameroon',c:'AF'},CN:{n:'China',c:'AS'},CO:{n:'Colombia',c:'SA'},CR:{n:'Costa Rica',c:'NA'},
  CU:{n:'Cuba',c:'NA'},CV:{n:'Cape Verde',c:'AF'},CY:{n:'Cyprus',c:'EU'},CZ:{n:'Czech Republic',c:'EU'},
  DE:{n:'Germany',c:'EU'},DJ:{n:'Djibouti',c:'AF'},DK:{n:'Denmark',c:'EU'},DM:{n:'Dominica',c:'NA'},
  DO:{n:'Dominican Republic',c:'NA'},DZ:{n:'Algeria',c:'AF'},EC:{n:'Ecuador',c:'SA'},EE:{n:'Estonia',c:'EU'},
  EG:{n:'Egypt',c:'AF'},EH:{n:'Western Sahara',c:'AF'},ER:{n:'Eritrea',c:'AF'},ES:{n:'Spain',c:'EU'},ET:{n:'Ethiopia',c:'AF'},
  FI:{n:'Finland',c:'EU'},FJ:{n:'Fiji',c:'OC'},FM:{n:'Micronesia',c:'OC'},FR:{n:'France',c:'EU'},GA:{n:'Gabon',c:'AF'},
  GB:{n:'United Kingdom',c:'EU'},GD:{n:'Grenada',c:'NA'},GE:{n:'Georgia',c:'AS'},GH:{n:'Ghana',c:'AF'},
  GM:{n:'Gambia',c:'AF'},GN:{n:'Guinea',c:'AF'},GQ:{n:'Equatorial Guinea',c:'AF'},GR:{n:'Greece',c:'EU'},
  GT:{n:'Guatemala',c:'NA'},GW:{n:'Guinea-Bissau',c:'AF'},GY:{n:'Guyana',c:'SA'},HN:{n:'Honduras',c:'NA'},
  HR:{n:'Croatia',c:'EU'},HT:{n:'Haiti',c:'NA'},HU:{n:'Hungary',c:'EU'},ID:{n:'Indonesia',c:'AS'},
  IE:{n:'Ireland',c:'EU'},IL:{n:'Israel',c:'AS'},IN:{n:'India',c:'AS'},IQ:{n:'Iraq',c:'AS'},
  IR:{n:'Iran',c:'AS'},IS:{n:'Iceland',c:'EU'},IT:{n:'Italy',c:'EU'},JM:{n:'Jamaica',c:'NA'},
  JO:{n:'Jordan',c:'AS'},JP:{n:'Japan',c:'AS'},KE:{n:'Kenya',c:'AF'},KG:{n:'Kyrgyzstan',c:'AS'},
  KH:{n:'Cambodia',c:'AS'},KI:{n:'Kiribati',c:'OC'},KM:{n:'Comoros',c:'AF'},KN:{n:'St Kitts',c:'NA'},
  KP:{n:'North Korea',c:'AS'},KR:{n:'South Korea',c:'AS'},KW:{n:'Kuwait',c:'AS'},KZ:{n:'Kazakhstan',c:'AS'},
  LA:{n:'Laos',c:'AS'},LB:{n:'Lebanon',c:'AS'},LC:{n:'St Lucia',c:'NA'},LI:{n:'Liechtenstein',c:'EU'},
  LK:{n:'Sri Lanka',c:'AS'},LR:{n:'Liberia',c:'AF'},LS:{n:'Lesotho',c:'AF'},LT:{n:'Lithuania',c:'EU'},
  LU:{n:'Luxembourg',c:'EU'},LV:{n:'Latvia',c:'EU'},LY:{n:'Libya',c:'AF'},MA:{n:'Morocco',c:'AF'},
  MC:{n:'Monaco',c:'EU'},MD:{n:'Moldova',c:'EU'},ME:{n:'Montenegro',c:'EU'},MG:{n:'Madagascar',c:'AF'},
  MH:{n:'Marshall Islands',c:'OC'},MK:{n:'North Macedonia',c:'EU'},ML:{n:'Mali',c:'AF'},MM:{n:'Myanmar',c:'AS'},
  MN:{n:'Mongolia',c:'AS'},MR:{n:'Mauritania',c:'AF'},MT:{n:'Malta',c:'EU'},MU:{n:'Mauritius',c:'AF'},
  MV:{n:'Maldives',c:'AS'},MW:{n:'Malawi',c:'AF'},MX:{n:'Mexico',c:'NA'},MY:{n:'Malaysia',c:'AS'},
  MZ:{n:'Mozambique',c:'AF'},NA:{n:'Namibia',c:'AF'},NE:{n:'Niger',c:'AF'},NG:{n:'Nigeria',c:'AF'},
  NI:{n:'Nicaragua',c:'NA'},NL:{n:'Netherlands',c:'EU'},NO:{n:'Norway',c:'EU'},NP:{n:'Nepal',c:'AS'},
  NR:{n:'Nauru',c:'OC'},NZ:{n:'New Zealand',c:'OC'},OM:{n:'Oman',c:'AS'},PA:{n:'Panama',c:'NA'},
  PE:{n:'Peru',c:'SA'},PG:{n:'Papua New Guinea',c:'OC'},PH:{n:'Philippines',c:'AS'},PK:{n:'Pakistan',c:'AS'},
  PL:{n:'Poland',c:'EU'},PT:{n:'Portugal',c:'EU'},PW:{n:'Palau',c:'OC'},PY:{n:'Paraguay',c:'SA'},
  QA:{n:'Qatar',c:'AS'},RO:{n:'Romania',c:'EU'},RS:{n:'Serbia',c:'EU'},RU:{n:'Russia',c:'EU'},
  RW:{n:'Rwanda',c:'AF'},SA:{n:'Saudi Arabia',c:'AS'},SB:{n:'Solomon Islands',c:'OC'},SC:{n:'Seychelles',c:'AF'},
  SD:{n:'Sudan',c:'AF'},SE:{n:'Sweden',c:'EU'},SG:{n:'Singapore',c:'AS'},SI:{n:'Slovenia',c:'EU'},
  SK:{n:'Slovakia',c:'EU'},SL:{n:'Sierra Leone',c:'AF'},SM:{n:'San Marino',c:'EU'},SN:{n:'Senegal',c:'AF'},
  SO:{n:'Somalia',c:'AF'},SR:{n:'Suriname',c:'SA'},SS:{n:'South Sudan',c:'AF'},ST:{n:'São Tomé',c:'AF'},
  SV:{n:'El Salvador',c:'NA'},SZ:{n:'Eswatini',c:'AF'},TD:{n:'Chad',c:'AF'},TG:{n:'Togo',c:'AF'},
  TH:{n:'Thailand',c:'AS'},TJ:{n:'Tajikistan',c:'AS'},TL:{n:'Timor-Leste',c:'AS'},TM:{n:'Turkmenistan',c:'AS'},
  TN:{n:'Tunisia',c:'AF'},TO:{n:'Tonga',c:'OC'},TR:{n:'Turkey',c:'EU'},TT:{n:'Trinidad & Tobago',c:'NA'},
  TV:{n:'Tuvalu',c:'OC'},TW:{n:'Taiwan',c:'AS'},TZ:{n:'Tanzania',c:'AF'},UA:{n:'Ukraine',c:'EU'},UG:{n:'Uganda',c:'AF'},
  US:{n:'United States',c:'NA'},UY:{n:'Uruguay',c:'SA'},UZ:{n:'Uzbekistan',c:'AS'},
  VA:{n:'Vatican',c:'EU'},VC:{n:'St Vincent',c:'NA'},VE:{n:'Venezuela',c:'SA'},VN:{n:'Vietnam',c:'AS'},
  VU:{n:'Vanuatu',c:'OC'},WS:{n:'Samoa',c:'OC'},XK:{n:'Kosovo',c:'EU'},YE:{n:'Yemen',c:'AS'},ZA:{n:'South Africa',c:'AF'},
  ZM:{n:'Zambia',c:'AF'},ZW:{n:'Zimbabwe',c:'AF'},
  // Dependent territories that carry their own real ISO 3166-1 alpha-2 code — kept
  // distinct from the sovereign country they belong to. Visiting Greenland is not
  // the same trip as visiting Denmark, and travel-tracking communities agree.
  FO:{n:'Faroe Islands',c:'EU'},GI:{n:'Gibraltar',c:'EU'},GL:{n:'Greenland',c:'NA'},
  HK:{n:'Hong Kong',c:'AS'},MO:{n:'Macau',c:'AS'},PR:{n:'Puerto Rico',c:'NA'},
  PS:{n:'Palestine',c:'AS'},SJ:{n:'Svalbard & Jan Mayen',c:'EU'},
}

// Country collection groups
const COLLECTIONS = {
  schengen: { name: 'Schengen Zone', icon: '🇪🇺', codes: ['AT','BE','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','SK','SI','ES','SE','CH'] },
  eu: { name: 'European Union', icon: '⭐', codes: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'] },
  g7: { name: 'G7 Nations', icon: '🏛️', codes: ['CA','FR','DE','IT','JP','GB','US'] },
  g20: { name: 'G20 Nations', icon: '🌐', codes: ['AR','AU','BR','CA','CN','FR','DE','IN','ID','IT','JP','KR','MX','RU','SA','ZA','TR','GB','US'] },
  asean: { name: 'ASEAN', icon: '🌏', codes: ['BN','KH','ID','LA','MY','MM','PH','SG','TH','VN'] },
  nordic: { name: 'Nordic Countries', icon: '❄️', codes: ['DK','FI','IS','NO','SE'] },
  brics: { name: 'BRICS+', icon: '💹', codes: ['BR','RU','IN','CN','ZA','AE','EG','ET','IR','SA'] },
  balkans: { name: 'Balkans', icon: '🏔️', codes: ['AL','BA','BG','HR','XK','MK','ME','RO','RS','SI'] },
  baltics: { name: 'Baltic States', icon: '🌊', codes: ['EE','LV','LT'] },
  benelux: { name: 'Benelux', icon: '🌷', codes: ['BE','LU','NL'] },
  maghreb: { name: 'Maghreb', icon: '🌙', codes: ['DZ','LY','MA','MR','TN'] },
  caribbean: { name: 'Caribbean', icon: '🌴', codes: ['AG','BB','BS','CU','DM','DO','GD','HT','JM','KN','LC','TT','VC'] },
  pacific: { name: 'Pacific Island Nations', icon: '🌊', codes: ['FJ','KI','MH','FM','NR','NZ','PW','PG','WS','SB','TO','TV','VU'] },
  southamerica: { name: 'South America', icon: '🦜', codes: ['AR','BO','BR','CL','CO','EC','GY','PY','PE','SR','UY','VE'] },
  centralamerica: { name: 'Central America', icon: '🌋', codes: ['BZ','CR','SV','GT','HN','MX','NI','PA'] },
  caucasus: { name: 'South Caucasus', icon: '🏔️', codes: ['AM','AZ','GE'] },
  stans: { name: 'Central Asian Stans', icon: '🐎', codes: ['KZ','KG','TJ','TM','UZ'] },
  gulf: { name: 'Gulf States', icon: '🕌', codes: ['BH','KW','OM','QA','SA','AE'] },
  micro: { name: 'Micro States', icon: '🔬', codes: ['VA','SM','MC','LI','AD'] },
  disputed: { name: 'Disputed & Unrecognised', icon: '🚩', codes: ['XK','TW','EH','PS'] },
  hardcore: { name: 'Hard-to-Reach Club', icon: '🦉', codes: ['KP','TM','NR','TV','KI','BT','TD','CF','SS','YE'] },
  landlocked: { name: 'Landlocked Countries', icon: '⛰️', codes: ['AT','BY','BO','BW','BF','BI','CF','TD','CZ','SZ','ET','HU','KZ','KG','LA','LS','LI','LU','MW','ML','MD','MN','NE','MK','PY','RW','SM','SK','SS','TJ','TM','UG','UZ','VA','ZM','ZW','AF','AM','AZ','BT','NP'] },
  territories: { name: 'Territories & Dependencies', icon: '🛰️', codes: ['GL','FO','SJ','HK','MO','PR','GI'] },
  // Purely-for-fun collections — trivia and wordplay, not geopolitics.
  doublelandlocked: { name: 'Landlocked²', icon: '🔒', codes: ['LI','UZ'] }, // landlocked by countries that are themselves landlocked — only two in the world
  wine: { name: 'Wine Route', icon: '🍷', codes: ['FR','IT','ES','PT','AR','CL','AU','ZA','GE','DE'] },
  beer: { name: 'Beer Belt', icon: '🍺', codes: ['DE','BE','CZ','IE','GB','NL'] },
  coffee: { name: 'Coffee Belt', icon: '☕', codes: ['ET','CO','BR','VN','GT','CR','KE','ID'] },
  tea: { name: 'Tea Route', icon: '🍵', codes: ['CN','IN','JP','LK','KE','TW'] },
  dollarised: { name: 'Dollar Diplomacy', icon: '💵', codes: ['PA','SV','EC','ZW','TL','PW','MH'] }, // countries that officially use the US dollar
  wrongside: { name: 'Wrong Side Of The Road', icon: '🚗', codes: ['GB','IE','AU','NZ','JP','ZA','IN','TH','ID','MT','CY'] }, // left-hand traffic
  multicapital: { name: 'More Than One Capital', icon: '🏙️', codes: ['ZA','BO','LK','BJ'] },
  holytrinity: { name: 'Holy Trinity', icon: '⛪', codes: ['KN','LC','VC'] }, // three Caribbean nations named after saints
  himalaya: { name: 'Himalayan Giants', icon: '🧗', codes: ['NP','BT','PK','IN','CN'] }, // home to every peak over 8,000m
  landclub: { name: 'The "-land" Club', icon: '🏞️', codes: ['IS','IE','FI','PL','NL','NZ','CH','TH'] }, // yes, Switzerland and Thailand count
  islands: { name: 'Island Nations', icon: '🏝️', codes: ['GB','IE','IS','CY','MT','JP','TW','PH','ID','SG','LK','MV','MG','MU','SC','KM','CV','ST','CU','DO','HT','JM','BS','BB','TT','DM','GD','LC','VC','KN','AG','NZ','FJ','PW','FM','MH','KI','NR','TO','TV','VU','WS','SB'] },
}
// Sovereign island nations with 10+ visited (parallel to Island Nations
// collection completion, but a milestone rather than an all-or-nothing set).
const ISLAND_HOPPER_THRESHOLD = 10

// ── Geocoding ──────────────────────────────────────────────────────────────────
// Country/territory codes are determined primarily from each place's own
// coordinates, checked against these approximate bounding boxes — not from
// whatever "country" field TREK may or may not have stored on the place.
// Boxes are [lngMin, latMin, lngMax, latMax], mainland/core-territory extents
// (Natural Earth-derived where available; hand-supplied for entries too small
// to survive at low resolution — micro-states, small islands, and the
// dependent territories that carry their own ISO code). This is intentionally
// approximate — a fun travel game, not a cadastral survey — so a place right
// on a border can occasionally land on the wrong side of it.
const COUNTRY_BBOXES = {
  AE:[51.58,22.5,56.4,26.06],AF:[60.53,29.32,75.16,38.49],AL:[19.3,39.62,21.02,42.69],AM:[43.58,38.74,46.51,41.25],
  AO:[11.64,-17.93,24.08,-4.44],AR:[-73.42,-55.25,-53.63,-21.83],AT:[9.48,46.43,16.98,49.04],AU:[113.34,-43.63,153.57,-10.67],
  AZ:[44.79,38.27,50.39,41.86],BA:[15.75,42.65,19.6,45.23],BD:[88.08,20.67,92.67,26.45],BE:[2.51,49.53,6.16,51.48],
  BF:[-5.47,9.61,2.18,15.12],BG:[22.38,41.23,28.56,44.23],BI:[29.02,-4.5,30.75,-2.35],BJ:[0.77,6.14,3.8,12.24],
  BN:[114.2,4.01,115.45,5.45],BO:[-69.59,-22.87,-57.5,-9.76],BR:[-73.99,-33.77,-34.73,5.24],BS:[-78.98,23.71,-77,27.04],
  BT:[88.81,26.72,92.1,28.3],BW:[19.9,-26.83,29.43,-17.66],BY:[23.2,51.32,32.69,56.17],BZ:[-89.23,15.89,-88.11,18.5],
  CA:[-141,41.68,-52.65,73.23],CD:[12.18,-13.26,31.17,5.26],CF:[14.46,2.27,27.37,11.14],CG:[11.09,-5.04,18.45,3.73],
  CH:[6.02,45.78,10.44,47.83],CI:[-8.6,4.34,-2.56,10.52],CL:[-75.64,-55.61,-66.96,-17.58],CM:[8.49,1.73,16.01,12.86],
  CN:[73.68,18.2,135.03,53.46],CO:[-78.99,-4.3,-66.88,12.44],CR:[-85.94,8.23,-82.55,11.22],CU:[-84.97,19.86,-74.18,23.19],
  CY:[32.26,34.57,34,35.17],CZ:[12.24,48.56,18.85,51.12],DE:[5.99,47.3,15.02,54.98],DJ:[41.66,10.93,43.32,12.7],
  DK:[8.09,54.8,12.69,57.73],DO:[-71.95,17.6,-68.32,19.88],DZ:[-8.68,19.06,12,37.12],EC:[-91.8,-5.0,-75.23,1.38],
  EE:[23.34,57.47,28.13,59.61],EG:[24.7,22,36.87,31.59],ER:[36.32,12.46,43.08,18],ES:[-18.2,27.6,4.33,43.75],
  ET:[32.95,3.42,47.79,14.96],FI:[20.65,59.85,31.52,70.16],FJ:[-180,-18.29,180,-16.02],FR:[-5,42.5,9.56,51.15],
  GA:[8.8,-3.98,14.43,2.33],GB:[-7.57,49.96,1.68,58.64],GE:[39.96,41.06,46.64,43.55],GH:[-3.24,4.71,1.06,11.1],
  GM:[-16.84,13.13,-13.84,13.88],GN:[-15.13,7.31,-7.83,12.59],GQ:[9.31,1.01,11.29,2.28],GR:[20.15,34.92,26.6,41.83],
  GT:[-92.23,13.74,-88.23,17.82],GW:[-16.68,11.04,-13.7,12.63],GY:[-61.41,1.27,-56.54,8.37],HN:[-89.35,12.98,-83.15,16.01],
  HR:[13.66,42.48,19.39,46.5],HT:[-74.46,18.03,-71.62,19.92],HU:[16.2,45.76,22.71,48.62],ID:[95.29,-10.36,141.03,5.48],
  IE:[-9.98,51.67,-6.03,55.13],IL:[34.27,29.5,35.84,33.28],IN:[68.18,7.97,97.4,35.49],IQ:[38.79,29.1,48.57,37.39],
  IR:[44.11,25.08,63.32,39.71],IS:[-24.33,63.5,-13.61,66.53],IT:[6.75,36.62,18.48,47.12],JM:[-78.34,17.7,-76.2,18.52],
  JO:[34.92,29.2,39.2,33.38],JP:[129.41,31.03,145.54,45.55],KE:[33.89,-4.68,41.86,5.51],KG:[69.46,39.28,80.26,43.3],
  KH:[102.35,10.49,107.61,14.57],KP:[124.27,37.67,130.78,42.99],KR:[126.12,34.39,129.47,38.61],KW:[46.57,28.53,48.42,30.06],
  KZ:[46.47,40.66,87.36,55.39],LA:[100.12,13.88,107.56,22.46],LB:[35.13,33.09,36.61,34.64],LK:[79.7,5.97,81.79,9.82],
  LR:[-11.44,4.36,-7.54,8.54],LS:[27,-30.65,29.33,-28.65],LT:[21.06,53.91,26.59,56.37],LU:[5.67,49.44,6.24,50.13],
  LV:[21.06,55.62,28.18,57.97],LY:[9.32,19.58,25.16,33.14],MA:[-17.02,21.42,-1.12,35.76],MD:[26.62,45.49,30.02,48.47],
  ME:[18.45,41.88,20.34,43.52],MG:[43.25,-25.6,50.48,-12.04],MK:[20.46,40.84,22.95,42.32],ML:[-12.17,10.1,4.27,24.97],
  MM:[92.3,9.93,101.18,28.34],MN:[87.75,41.6,119.77,52.05],MR:[-17.06,14.62,-4.92,27.4],MW:[32.69,-16.8,35.77,-9.23],
  MX:[-117.13,14.54,-86.81,32.72],MY:[100.09,0.77,119.18,6.93],MZ:[30.18,-26.74,40.78,-10.32],NA:[11.73,-29.05,25.08,-16.94],
  NE:[0.3,11.66,15.9,23.47],NG:[2.69,4.24,14.58,13.87],NI:[-87.67,10.73,-83.15,15.02],NL:[3.31,50.8,7.09,53.51],
  NO:[4.99,58.08,31.29,70.92],NP:[80.09,26.4,88.17,30.42],NZ:[166.51,-46.64,178.52,-34.45],OM:[52,16.65,59.81,26.4],
  PA:[-82.97,7.22,-77.24,9.61],PE:[-81.41,-18.35,-68.67,-0.06],PG:[141,-10.65,156.02,-2.5],PH:[117.17,5.58,126.54,18.51],
  PK:[60.87,23.69,77.84,37.13],PL:[14.07,49.03,24.03,54.85],PT:[-9.53,36.84,-6.39,42.28],PY:[-62.69,-27.55,-54.29,-19.34],
  QA:[50.74,24.56,51.61,26.11],RO:[20.22,43.69,29.63,48.22],RS:[18.83,42.25,22.99,46.17],RU:[19.6,41.15,180,81.25],
  RW:[29.02,-2.92,30.82,-1.13],SA:[34.63,16.35,55.67,32.16],SB:[156.49,-10.83,162.4,-6.6],SD:[21.94,8.62,38.41,22],
  SE:[11.03,55.36,23.9,69.11],SI:[13.7,45.45,16.56,46.85],SK:[16.88,47.76,22.56,49.57],SL:[-13.25,6.79,-10.23,10.05],
  SN:[-17.63,12.33,-11.47,16.6],SO:[40.98,-1.68,51.13,12.02],SR:[-58.04,1.82,-53.96,6.03],SS:[23.89,3.51,35.3,12.25],
  SV:[-90.1,13.15,-87.72,14.42],SZ:[30.68,-27.29,32.07,-25.66],TD:[13.54,7.42,23.89,23.41],TG:[-0.05,5.93,1.87,11.02],
  TH:[97.38,5.69,105.59,20.42],TJ:[67.44,36.74,74.98,40.96],TL:[124.97,-9.39,127.34,-8.27],TM:[52.5,35.27,66.55,42.75],
  TN:[7.52,30.31,11.49,37.35],TR:[26.04,35.82,44.79,42.14],TT:[-61.95,10,-60.9,10.89],TW:[120.11,21.97,121.95,25.3],
  TZ:[29.34,-11.72,40.32,-0.95],UA:[22.09,44.36,40.08,52.34],UG:[29.58,-1.44,35.04,4.25],US:[-125,25,-66.96,49.5],
  UY:[-58.43,-34.95,-53.21,-30.11],UZ:[55.93,37.14,73.06,45.59],VE:[-73.3,0.72,-59.76,12.16],VN:[102.17,8.6,109.34,23.35],
  VU:[166.63,-16.6,167.84,-14.63],YE:[42.6,12.59,53.11,19],ZA:[16.34,-34.82,32.83,-22.09],ZM:[21.89,-17.96,33.49,-8.24],
  ZW:[25.26,-22.27,32.85,-15.51],
  // Too small to survive the low-resolution source data — hand-supplied.
  AD:[1.41,42.43,1.79,42.66],AG:[-61.92,16.99,-61.67,17.73],BB:[-59.65,13.04,-59.42,13.34],BH:[50.38,25.57,50.82,26.29],
  CV:[-25.36,14.8,-22.66,17.21],DM:[-61.48,15.2,-61.24,15.64],EH:[-17.1,20.77,-8.68,27.67],FM:[138.0,1.0,163.5,10.0],GD:[-61.8,11.98,-61.6,12.3],
  KI:[169.5,-11.5,178.5,4.7],KM:[43.16,-12.47,44.54,-11.36],KN:[-62.87,17.09,-62.54,17.42],LC:[-61.08,13.7,-60.87,14.11],
  LI:[9.47,47.05,9.64,47.27],MC:[7.4,43.72,7.44,43.75],MH:[160.75,4.57,172.16,14.63],MT:[14.18,35.79,14.58,36.08],
  MU:[57.3,-20.53,63.51,-19.6],MV:[72.63,-0.7,73.75,7.1],NR:[166.9,-0.56,166.96,-0.49],PW:[131.08,2.8,134.72,8.09],
  SC:[46.2,-10.23,56.3,-3.7],SG:[103.6,1.15,104.09,1.47],SM:[12.4,43.89,12.52,43.99],ST:[6.44,0.02,7.47,1.75],
  TO:[-176.22,-22.4,-173.7,-15.56],TV:[176.06,-9.5,179.9,-5.6],VA:[12.44,41.9,12.46,41.91],VC:[-61.5,12.53,-61.1,13.38],
  WS:[-172.8,-14.06,-171.4,-13.43],XK:[20.02,41.86,21.8,43.27],
  // Dependent territories with their own ISO code — hand-supplied (small enough
  // that most low/medium-resolution country datasets don't carry them either).
  FO:[-7.68,61.4,-6.32,62.39],GI:[-5.36,36.11,-5.34,36.16],GL:[-73.3,60.04,-12.21,83.65],
  HK:[113.83,22.15,114.44,22.56],MO:[113.53,22.11,113.6,22.22],PR:[-67.24,17.95,-65.59,18.52],
  PS:[34.2,31.2,35.55,32.6],SJ:[10.5,76.4,33.5,80.8],
}
const BBOX_CODES = Object.keys(COUNTRY_BBOXES)
function boxArea([lngMin, latMin, lngMax, latMax]) { return (lngMax - lngMin) * (latMax - latMin) }
function within([lngMin, latMin, lngMax, latMax], lat, lng) {
  return lng >= lngMin && lng <= lngMax && lat >= latMin && lat <= latMax
}
// How centrally the point sits inside the box, as a fraction of the box's own
// span (0 = right on an edge, 0.5 = dead center) — used to break ties between
// same-scale neighbouring countries whose boxes overlap along a shared border.
function marginFraction([lngMin, latMin, lngMax, latMax], lat, lng) {
  const lngSpan = lngMax - lngMin, latSpan = latMax - latMin
  if (lngSpan <= 0 || latSpan <= 0) return 1
  const mx = Math.min(lng - lngMin, lngMax - lng) / lngSpan
  const my = Math.min(lat - latMin, latMax - lat) / latSpan
  return Math.min(mx, my)
}
// Geographic exclaves whose real territory is disconnected from — but whose
// rectangle overlaps — a much larger country's box, so pure area comparison
// picks the wrong one every time (Kaliningrad's box also overlaps Poland's,
// but Poland ≠ Kaliningrad's sovereign, Russia). Checked before the general
// scan; each entry forces its country code regardless of what else matches.
const EXCLAVE_OVERRIDES = [
  { box: [19.6, 54.3, 22.8, 55.3], code: 'RU' }, // Kaliningrad
]

// Curated sub-national/breakaway regions with no ISO code of their own — flavor
// badges only. A hit here doesn't affect country/collection counts; the place
// still counts toward whichever sovereign country's box it also falls in.
const TERRITORY_BBOXES = [
  { id: 'gagauzia', box: [28.6, 45.85, 29.5, 46.45], icon: '🐴', title: 'Gagauzia? Wow.', desc: "Passed through Moldova's autonomous Gagauzia region — deep cut" },
  { id: 'transnistria', box: [27.5, 46.5, 29.9, 48.0], icon: '☭', title: 'Frozen In Time', desc: 'Passed through Transnistria, the unrecognised breakaway state' },
  { id: 'kaliningrad', box: [19.6, 54.3, 22.8, 55.3], icon: '⚓', title: 'Exclave Explorer', desc: "Passed through Kaliningrad, Russia's Baltic exclave" },
  { id: 'scotland', box: [-8.6, 54.6, -0.7, 60.9], icon: '🏴', title: 'Devolution Enjoyer', desc: 'Passed through Scotland' },
  { id: 'catalonia', box: [0.15, 40.5, 3.3, 42.9], icon: '🎗️', title: 'Independència', desc: 'Passed through Catalonia' },
  { id: 'crimea', box: [32.4, 44.3, 36.7, 46.2], icon: '⚡', title: 'Contested Coastline', desc: 'Passed through Crimea' },
  { id: 'easterisland', box: [-109.55, -27.22, -109.2, -27.0], icon: '🗿', title: 'Head In The Clouds', desc: 'Passed through Easter Island / Rapa Nui' },
  { id: 'zanzibar', box: [39.1, -6.5, 39.7, -5.7], icon: '🌶️', title: 'Spice Route', desc: 'Passed through Zanzibar' },
  { id: 'kurdistan', box: [42.3, 35.0, 45.5, 37.4], icon: '🏳️', title: 'Stateless Nation', desc: 'Passed through the Kurdistan Region of Iraq' },
]

function coordOf(p) {
  if (!p) return null
  const lat = Number(p.lat ?? p.latitude ?? p.Lat ?? p.Latitude)
  const lng = Number(p.lng ?? p.lon ?? p.long ?? p.longitude ?? p.Lng ?? p.Lon ?? p.Longitude)
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) return [lat, lng]
  return null
}
function countryFromCoords(lat, lng) {
  for (const ov of EXCLAVE_OVERRIDES) {
    if (within(ov.box, lat, lng)) return ov.code
  }

  const matches = BBOX_CODES.filter(code => within(COUNTRY_BBOXES[code], lat, lng))
  if (matches.length === 0) return null
  if (matches.length === 1) return matches[0]

  // Score = how centrally the point sits (margin) over how tightly the box is
  // drawn (√area). A true enclave (Vatican-in-Italy) wins on area alone even
  // with an unremarkable margin; two same-scale bordering countries whose
  // rectangles overlap near a shared border are decided by which one the
  // point is actually deep inside, not by whichever box is a shade smaller.
  let best = matches[0], bestScore = -1
  for (const code of matches) {
    const box = COUNTRY_BBOXES[code]
    const score = marginFraction(box, lat, lng) / Math.sqrt(boxArea(box))
    if (score > bestScore) { bestScore = score; best = code }
  }
  return best
}
function territoriesFromCoords(lat, lng) {
  const hits = []
  for (const t of TERRITORY_BBOXES) {
    const [lngMin, latMin, lngMax, latMax] = t.box
    if (lng >= lngMin && lng <= lngMax && lat >= latMin && lat <= latMax) hits.push(t.id)
  }
  return hits
}
// Only used when a place has no usable coordinates at all — whatever TREK (or
// whoever added the place) happened to record.
function fallbackCode(p) {
  const raw = (p?.country_code || p?.countryCode || '').toString().toUpperCase()
  return (raw.length === 2 && COUNTRY_DATA[raw]) ? raw : null
}
const ARCTIC_CIRCLE_LAT = 66.5
function classifyPlace(p) {
  const coord = coordOf(p)
  if (!coord) return { code: fallbackCode(p), territories: [], arctic: false }
  const [lat, lng] = coord
  const code = countryFromCoords(lat, lng) || fallbackCode(p)
  return { code, territories: territoriesFromCoords(lat, lng), arctic: lat >= ARCTIC_CIRCLE_LAT }
}
// Classify every place in a trip at once — the one function every route uses.
function analyzePlaces(places) {
  const countries = new Set(), territories = new Set()
  let arctic = false
  for (const p of places || []) {
    const { code, territories: hits, arctic: isArctic } = classifyPlace(p)
    if (code) countries.add(code)
    for (const h of hits) territories.add(h)
    if (isArctic) arctic = true
  }
  return { countries: [...countries], territories: [...territories], arctic }
}
// Best-effort day→places extraction. The day/place-assignment shape isn't
// pinned down in the SDK docs, so this tries the field names a Day object is
// most likely to carry and quietly returns [] rather than throw if none fit —
// the "Same Day Explorer" badge is a bonus, not something worth crashing over.
function placesForDay(day) {
  if (Array.isArray(day?.places)) return day.places
  if (Array.isArray(day?.assignments)) return day.assignments.map(a => a?.place || a).filter(Boolean)
  if (Array.isArray(day?.items)) return day.items.map(a => a?.place || a).filter(Boolean)
  return []
}

// ── Migration ─────────────────────────────────────────────────────────────────
const MIGRATION = `CREATE TABLE IF NOT EXISTS stamps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  country_code TEXT NOT NULL UNIQUE,
  source TEXT DEFAULT 'trip_scan',
  first_visited TEXT,
  trip_id INTEGER,
  synced_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS achievement_seen (
  achievement_id TEXT PRIMARY KEY,
  unlocked_at TEXT DEFAULT (datetime('now'))
);`

// ── Difficulty tiers ──────────────────────────────────────────────────────────
// Four tiers (Explorer → Adventurer → Legend → Mythical), assigned per-badge
// rather than by a single formula: milestones/trip-feats/continents get an
// explicit id->tier below (their difficulty depends on the real-world number,
// not just their `total` field), everything else falls back to a size-based
// rule from its `total`. A badge with no rule at all defaults to Adventurer —
// safer than silently mis-ranking something as trivially Easy.
const TIER_ORDER = ['explorer', 'adventurer', 'legend', 'mythical']
const TIER_LABEL = { explorer: 'Explorer', adventurer: 'Adventurer', legend: 'Legend', mythical: 'Mythical' }
const DIFFICULTY_OVERRIDES = {
  first_stamp: 'explorer', globetrotter_5: 'explorer', globetrotter_10: 'adventurer',
  globetrotter_25: 'adventurer', globetrotter_50: 'legend', globetrotter_100: 'legend',
  globetrotter_150: 'mythical', all_countries: 'mythical',
  continent_an: 'mythical', six_continents: 'legend',
  territory_hunter_1: 'explorer', territory_hunter_3: 'adventurer', territory_hunter_all: 'legend',
  island_hopper: 'adventurer', arctic_explorer: 'legend', same_day_explorer: 'explorer',
  territory_first: 'explorer', territory_three: 'adventurer',
  first_trip: 'explorer', ten_trips: 'adventurer', twentyfive_trips: 'legend',
  multi_continent_trip: 'adventurer', country_collector: 'adventurer',
  repeat_offender: 'explorer', one_and_done: 'adventurer',
}
function difficultyFor(a) {
  if (DIFFICULTY_OVERRIDES[a.id]) return DIFFICULTY_OVERRIDES[a.id]
  if (a.type === 'continent') return 'explorer' // any single (non-Antarctic) continent
  if (a.type === 'trivia') return 'explorer' // unlocked by visiting one easy-to-reach country
  if (a.type === 'niche') return 'adventurer' // curated sub-national spots — a deliberate detour
  if (a.type === 'collection') {
    const n = a.total || 0
    if (n <= 4) return 'adventurer' // small set, but ALL-of-it is still a real ask
    if (n <= 10) return 'legend'
    return 'mythical' // e.g. every EU/Schengen/landlocked/island-nation country
  }
  return 'adventurer'
}
function withDifficulty(achievements) {
  return achievements.map(a => {
    const tier = difficultyFor(a)
    return { ...a, tier, tierLabel: TIER_LABEL[tier], tierRank: TIER_ORDER.indexOf(tier) + 1 }
  })
}

// ── Achievement definitions ───────────────────────────────────────────────────
function computeAchievements(visitedCodes, tripStats, territoryHits, extras) {
  const { arcticHit = false, maxCountriesInDay = 0 } = extras || {}
  const count = visitedCodes.length
  const continents = new Set(visitedCodes.map(c => COUNTRY_DATA[c]?.c).filter(Boolean))
  const achievements = []

  // Country milestones
  const countryMilestones = [
    { n: 1, id: 'first_stamp', icon: '🌍', title: 'First Stamp', desc: 'Visited your first foreign country' },
    { n: 5, id: 'globetrotter_5', icon: '✈️', title: 'Taking Off', desc: '5 countries visited' },
    { n: 10, id: 'globetrotter_10', icon: '🗺️', title: 'Explorer', desc: '10 countries visited' },
    { n: 25, id: 'globetrotter_25', icon: '🧭', title: 'Seasoned Traveller', desc: '25 countries visited' },
    { n: 50, id: 'globetrotter_50', icon: '🌐', title: 'Globetrotter', desc: '50 countries visited' },
    { n: 100, id: 'globetrotter_100', icon: '👑', title: 'Century Club', desc: '100 countries visited' },
    { n: 150, id: 'globetrotter_150', icon: '💎', title: 'World Citizen', desc: '150 countries visited' },
    { n: 193, id: 'all_countries', icon: '🏆', title: 'Every Country', desc: 'All 193 UN member states visited' },
  ]
  for (const m of countryMilestones) {
    achievements.push({ ...m, unlocked: count >= m.n, progress: Math.min(count, m.n), total: m.n, type: 'milestone' })
  }

  // Continent achievements
  const continentAchievements = [
    { id: 'continent_eu', icon: '🏰', title: 'European', desc: 'Visited Europe', continent: 'EU' },
    { id: 'continent_as', icon: '🏯', title: 'Asian', desc: 'Visited Asia', continent: 'AS' },
    { id: 'continent_af', icon: '🦁', title: 'African', desc: 'Visited Africa', continent: 'AF' },
    { id: 'continent_na', icon: '🗽', title: 'North American', desc: 'Visited North America', continent: 'NA' },
    { id: 'continent_sa', icon: '🦋', title: 'South American', desc: 'Visited South America', continent: 'SA' },
    { id: 'continent_oc', icon: '🦘', title: 'Oceanian', desc: 'Visited Oceania', continent: 'OC' },
    { id: 'continent_an', icon: '🐧', title: 'Antarctic Explorer', desc: 'Visited Antarctica', continent: 'AN' },
  ]
  for (const a of continentAchievements) {
    achievements.push({ ...a, unlocked: continents.has(a.continent), progress: continents.has(a.continent) ? 1 : 0, total: 1, type: 'continent' })
  }

  // Trivia — one true, hopefully-fun fact per country, unlocked just by visiting it
  const TRIVIA_FACTS = [
    { code: 'NP', id: 'trivia_np', icon: '🔺', title: 'Not Your Average Rectangle', desc: "Nepal's flag is the only non-quadrilateral national flag in the world" },
    { code: 'VA', id: 'trivia_va', icon: '📏', title: 'Smallest Of Them All', desc: 'The Vatican is the smallest sovereign state on Earth by both area and population' },
    { code: 'MC', id: 'trivia_mc', icon: '🧍', title: 'Personal Space? Never Heard Of It', desc: "Monaco is the world's most densely populated sovereign country" },
    { code: 'MN', id: 'trivia_mn', icon: '🌾', title: 'Elbow Room', desc: 'Mongolia has the lowest population density of any sovereign state' },
    { code: 'IS', id: 'trivia_is', icon: '🦟', title: 'Zero Mosquitoes', desc: 'Iceland is one of the only places on Earth with no native mosquitoes' },
    { code: 'AD', id: 'trivia_ad', icon: '🚫', title: 'No Airport, No Problem', desc: 'Andorra is one of the few countries with no airport and no train station' },
    { code: 'NZ', id: 'trivia_nz', icon: '🥝', title: 'Sheep Outnumber People', desc: 'New Zealand has roughly five sheep for every person' },
    { code: 'SM', id: 'trivia_sm', icon: '📜', title: "World's Oldest Republic", desc: 'San Marino has existed continuously as a republic since 301 AD' },
    { code: 'CH', id: 'trivia_ch', icon: '☮️', title: 'Officially Neutral Since 1815', desc: "Switzerland's permanent neutrality is internationally recognised" },
    { code: 'BT', id: 'trivia_bt', icon: '😊', title: 'Measures Happiness, Not GDP', desc: 'Bhutan is famous for tracking Gross National Happiness alongside the economy' },
    { code: 'JP', id: 'trivia_jp', icon: '🥤', title: "More Vending Machines Than You'd Think", desc: 'Japan has one of the highest vending-machine densities in the world' },
    { code: 'AU', id: 'trivia_au', icon: '🕷️', title: 'Everything Here Can Technically Kill You', desc: "Australia's wildlife reputation precedes it" },
    { code: 'RU', id: 'trivia_ru', icon: '🌍', title: 'Eleven Time Zones', desc: "Russia spans more time zones than any other country on Earth" },
    { code: 'CA', id: 'trivia_ca', icon: '🦫', title: 'More Lakes Than The Rest Of The World Combined', desc: 'Canada holds roughly 60% of the world\'s lakes' },
    { code: 'CL', id: 'trivia_cl', icon: '📏', title: "4,300km Long, Never More Than 350km Wide", desc: "Chile is the world's longest north-south country" },
    { code: 'EG', id: 'trivia_eg', icon: '🏜️', title: '95% Uninhabited', desc: 'Nearly all Egyptians live on just 5% of the land, along the Nile' },
    { code: 'FI', id: 'trivia_fi', icon: '🏝️', title: 'A Country Made Of Islands', desc: 'Finland has been measured with over 168,000 lakes and 179,000 islands' },
    { code: 'GR', id: 'trivia_gr', icon: '🏝️', title: 'Six Thousand Islands', desc: 'Greece has around 6,000 islands and islets, of which only ~230 are inhabited' },
    { code: 'IN', id: 'trivia_in', icon: '🗳️', title: "World's Largest Democracy", desc: 'India runs elections for close to a billion eligible voters' },
    { code: 'ID', id: 'trivia_id', icon: '🌋', title: 'Seventeen Thousand Islands', desc: "Indonesia is the world's largest archipelagic state" },
    { code: 'LU', id: 'trivia_lu', icon: '🌐', title: "One Of The World's Few Grand Duchies", desc: "Luxembourg is the world's last remaining sovereign grand duchy" },
    { code: 'NO', id: 'trivia_no', icon: '☀️', title: 'The Midnight Sun', desc: 'Parts of northern Norway see continuous daylight for weeks each summer' },
    { code: 'PH', id: 'trivia_ph', icon: '🏝️', title: 'Seven Thousand Six Hundred Islands', desc: 'The Philippines is made up of over 7,600 islands' },
    { code: 'SG', id: 'trivia_sg', icon: '🌳', title: 'A City That Is Also A Country', desc: "Singapore is one of only three sovereign city-states in the world" },
    { code: 'TR', id: 'trivia_tr', icon: '🌉', title: 'On Two Continents At Once', desc: 'Istanbul is the only major city in the world split across two continents' },
    { code: 'US', id: 'trivia_us', icon: '🏞️', title: 'The First National Park', desc: 'Yellowstone, established in 1872, was the first national park anywhere in the world' },
    { code: 'VU', id: 'trivia_vu', icon: '🌋', title: 'The Happiest Place On Earth', desc: 'Vanuatu has repeatedly topped the Happy Planet Index' },
    { code: 'PW', id: 'trivia_pw', icon: '🪼', title: 'Swim With Millions Of Jellyfish', desc: "Palau's Jellyfish Lake is home to millions of stingless jellyfish" },
    { code: 'KP', id: 'trivia_kp', icon: '🕰️', title: 'Ran On Its Own Time Zone', desc: 'North Korea briefly kept a unique 30-minute-offset time zone from 2015-2018' },
  ]
  for (const f of TRIVIA_FACTS) {
    const hit = visitedCodes.includes(f.code)
    achievements.push({ id: f.id, icon: f.icon, title: f.title, desc: f.desc, unlocked: hit, progress: hit ? 1 : 0, total: 1, type: 'trivia' })
  }

  // Continent collection
  const allContinents = ['EU','AS','AF','NA','SA','OC']
  const continentCount = allContinents.filter(c => continents.has(c)).length
  achievements.push({
    id: 'six_continents', icon: '🌏', title: 'Six Continents', desc: 'Visited all 6 inhabited continents',
    unlocked: continentCount >= 6, progress: continentCount, total: 6, type: 'collection',
  })

  // Collection achievements
  for (const [key, col] of Object.entries(COLLECTIONS)) {
    const visited = col.codes.filter(c => visitedCodes.includes(c)).length
    const total = col.codes.length
    achievements.push({
      id: 'collection_' + key, icon: col.icon, title: col.name + ' Complete',
      desc: `Visited all ${total} ${col.name} countries`,
      unlocked: visited >= total, progress: visited, total, type: 'collection',
      collectionKey: key,
    })
  }

  // Trip-based achievements
  if (tripStats) {
    achievements.push({
      id: 'first_trip', icon: '🎒', title: 'Bon Voyage', desc: 'Completed your first trip',
      unlocked: tripStats.totalTrips >= 1, progress: Math.min(tripStats.totalTrips, 1), total: 1, type: 'trip',
    })
    achievements.push({
      id: 'ten_trips', icon: '🧳', title: 'Frequent Flyer', desc: '10 trips completed',
      unlocked: tripStats.totalTrips >= 10, progress: Math.min(tripStats.totalTrips, 10), total: 10, type: 'trip',
    })
    achievements.push({
      id: 'twentyfive_trips', icon: '🛫', title: 'Elite Status', desc: '25 trips completed',
      unlocked: tripStats.totalTrips >= 25, progress: Math.min(tripStats.totalTrips, 25), total: 25, type: 'trip',
    })
    achievements.push({
      id: 'multi_continent_trip', icon: '🌍', title: 'Hemisphere Hopper', desc: 'Visited 3+ continents in a single trip',
      unlocked: tripStats.maxContinentsInTrip >= 3, progress: Math.min(tripStats.maxContinentsInTrip, 3), total: 3, type: 'trip',
    })
    achievements.push({
      id: 'country_collector', icon: '📮', title: 'Country Collector', desc: 'Visited 5+ countries in a single trip',
      unlocked: tripStats.maxCountriesInTrip >= 5, progress: Math.min(tripStats.maxCountriesInTrip, 5), total: 5, type: 'trip',
    })
    achievements.push({
      id: 'repeat_offender', icon: '🔁', title: 'Repeat Offender', desc: 'Returned to the same country on 3+ separate trips',
      unlocked: (tripStats.maxRepeatVisits || 0) >= 3, progress: Math.min(tripStats.maxRepeatVisits || 0, 3), total: 3, type: 'trip',
    })
    achievements.push({
      id: 'one_and_done', icon: '🏡', title: 'Why Go Anywhere Else', desc: '5+ trips, all to the same single country',
      unlocked: tripStats.totalTrips >= 5 && count === 1, progress: (tripStats.totalTrips >= 5 && count === 1) ? 1 : 0, total: 1, type: 'trip',
    })
  }

  // Territory milestones — how many of the dependent territories (own ISO
  // code, tracked as regular stamps) have been visited, parallel to the
  // country milestones above.
  const territoryCodes = COLLECTIONS.territories.codes
  const territoryVisitedCount = territoryCodes.filter(c => visitedCodes.includes(c)).length
  const territoryMilestones = [
    { n: 1, id: 'territory_hunter_1', icon: '🗺️', title: 'Territory Hunter', desc: 'Visited your first dependent territory' },
    { n: 3, id: 'territory_hunter_3', icon: '🧳', title: 'Territory Collector', desc: '3 dependent territories visited' },
    { n: territoryCodes.length, id: 'territory_hunter_all', icon: '👑', title: 'Every Territory', desc: `All ${territoryCodes.length} tracked dependent territories visited` },
  ]
  for (const m of territoryMilestones) {
    achievements.push({ ...m, unlocked: territoryVisitedCount >= m.n, progress: Math.min(territoryVisitedCount, m.n), total: m.n, type: 'milestone' })
  }

  // Island Hopper — visited N sovereign island nations (see COLLECTIONS.islands
  // for the underlying list; this is a milestone, not the full-set collection).
  const islandVisitedCount = COLLECTIONS.islands.codes.filter(c => visitedCodes.includes(c)).length
  achievements.push({
    id: 'island_hopper', icon: '🏝️', title: 'Island Hopper', desc: `Visited ${ISLAND_HOPPER_THRESHOLD}+ island nations`,
    unlocked: islandVisitedCount >= ISLAND_HOPPER_THRESHOLD, progress: Math.min(islandVisitedCount, ISLAND_HOPPER_THRESHOLD), total: ISLAND_HOPPER_THRESHOLD, type: 'collection',
  })

  // Arctic Explorer — any place at or above the Arctic Circle (66.5°N).
  achievements.push({
    id: 'arctic_explorer', icon: '🧊', title: 'Arctic Explorer', desc: 'Visited a place above the Arctic Circle',
    unlocked: arcticHit, progress: arcticHit ? 1 : 0, total: 1, type: 'niche',
  })

  // Same Day Explorer — 2+ countries visited on a single itinerary day.
  achievements.push({
    id: 'same_day_explorer', icon: '🌅', title: 'Same Day Explorer', desc: 'Visited 2+ countries in a single day',
    unlocked: maxCountriesInDay >= 2, progress: Math.min(maxCountriesInDay, 2), total: 2, type: 'trip',
  })

  // Niche territory achievements — spotted via place geocodes, not Atlas
  const territorySet = new Set(territoryHits || [])
  achievements.push({
    id: 'territory_first', icon: '📍', title: 'Off The Main Road',
    desc: 'A trip place landed inside one of the niche territories below',
    unlocked: territorySet.size >= 1, progress: Math.min(territorySet.size, 1), total: 1, type: 'niche',
  })
  achievements.push({
    id: 'territory_three', icon: '🕵️', title: 'Deep Cut', desc: '3+ niche territories visited',
    unlocked: territorySet.size >= 3, progress: Math.min(territorySet.size, 3), total: 3, type: 'niche',
  })
  for (const t of TERRITORY_BBOXES) {
    const hit = territorySet.has(t.id)
    achievements.push({ id: 'territory_' + t.id, icon: t.icon, title: t.title, desc: t.desc, unlocked: hit, progress: hit ? 1 : 0, total: 1, type: 'niche' })
  }

  return withDifficulty(achievements)
}

module.exports = definePlugin({
  async onLoad(ctx) {
    ctx.log.info('passport-game loaded')
    try {
      await ctx.db.migrate('init_v1', MIGRATION)
    } catch (e) {
      ctx.log.error('migrate failed: ' + e.message)
    }
  },

  // ── Trip card hook — show country count on dashboard ───────────────────────
  hooks: {
    tripCardProvider: {
      async getCards(tripIds, ctx) {
        const cards = []
        try {
          for (const tripId of tripIds) {
            try {
              const places = await ctx.trips.getPlaces(Number(tripId))
              const { countries } = analyzePlaces(places)
              if (countries.length > 0) {
                cards.push({
                  tripId: Number(tripId),
                  id: 'passport-countries-' + String(tripId),
                  label: countries.length + (countries.length === 1 ? ' country' : ' countries'),
                  icon: 'Stamp',
                  tone: 'default',
                })
              }
            } catch (_e) {}
          }
        } catch (e) {
          ctx.log.warn('tripCardProvider error: ' + e.message)
        }
        return cards
      },
    },
  },

  routes: [

    // ── Dashboard data ─────────────────────────────────────────────────────
    {
      method: 'GET', path: '/dashboard', auth: true,
      async handler(req, ctx) {
        const result = await tryAttempt(async () => {
          // Countries earned so far (persisted — always trip-derived, never hand-added)
          const stamps = await ctx.db.query('SELECT country_code, source, first_visited, trip_id, synced_at FROM stamps ORDER BY first_visited ASC')
          const allVisited = stamps.map(r => r.country_code)

          // Walk every trip's places once — feeds trip stats, the trips tab, and
          // niche-territory detection all from the same geocode pass.
          const trips = await ctx.trips.listMine()
          const tripStats = { totalTrips: trips.length, maxContinentsInTrip: 0, maxCountriesInTrip: 0, maxRepeatVisits: 0 }
          const tripsWithCountries = []
          const territoryHitSet = new Set()
          const tripCountByCountry = {}
          let arcticHit = false
          let maxCountriesInDay = 0

          for (const trip of trips) {
            try {
              const places = await ctx.trips.getPlaces(trip.id)
              const { countries: codes, territories, arctic } = analyzePlaces(places)
              for (const t of territories) territoryHitSet.add(t)
              if (arctic) arcticHit = true
              try {
                const days = await ctx.trips.getDays(trip.id)
                for (const day of days || []) {
                  const dayCountries = analyzePlaces(placesForDay(day)).countries.length
                  maxCountriesInDay = Math.max(maxCountriesInDay, dayCountries)
                }
              } catch (_e) {}
              if (codes.length > 0) {
                const continents = new Set(codes.map(c => COUNTRY_DATA[c]?.c).filter(Boolean))
                tripStats.maxCountriesInTrip = Math.max(tripStats.maxCountriesInTrip, codes.length)
                tripStats.maxContinentsInTrip = Math.max(tripStats.maxContinentsInTrip, continents.size)
                for (const code of codes) {
                  tripCountByCountry[code] = (tripCountByCountry[code] || 0) + 1
                  tripStats.maxRepeatVisits = Math.max(tripStats.maxRepeatVisits, tripCountByCountry[code])
                }
                tripsWithCountries.push({
                  id: trip.id, title: trip.title, start_date: trip.start_date, end_date: trip.end_date,
                  countries: codes, continentCount: continents.size,
                  newCountries: codes.filter(c => stamps.find(s => s.country_code === c && s.trip_id === trip.id)),
                })
              }
            } catch (_e) {}
          }

          const territoryHits = TERRITORY_BBOXES.filter(t => territoryHitSet.has(t.id))
            .map(t => ({ id: t.id, icon: t.icon, title: t.title }))

          // Achievements
          const achievements = computeAchievements(allVisited, tripStats, [...territoryHitSet], { arcticHit, maxCountriesInDay })

          // Collection progress
          const collectionProgress = {}
          for (const [key, col] of Object.entries(COLLECTIONS)) {
            const visited = col.codes.filter(c => allVisited.includes(c))
            collectionProgress[key] = { ...col, visited: visited.length, total: col.codes.length, visitedCodes: visited }
          }

          // Continent breakdown
          const continentBreakdown = {}
          for (const code of allVisited) {
            const cont = COUNTRY_DATA[code]?.c
            if (cont) { continentBreakdown[cont] = (continentBreakdown[cont] || 0) + 1 }
          }

          return {
            stamps,
            totalCountries: allVisited.length,
            continentBreakdown,
            achievements,
            collectionProgress,
            tripStats,
            tripsWithCountries,
            territoryHits,
          }
        })
        return safeJson(200, result)
      },
    },

    // ── Scan trips to discover new countries ───────────────────────────────
    {
      method: 'POST', path: '/scan-trips', auth: true,
      async handler(req, ctx) {
        const result = await tryAttempt(async () => {
          const trips = await ctx.trips.listMine()
          const existing = await ctx.db.query('SELECT country_code FROM stamps')
          const existingCodes = new Set(existing.map(r => r.country_code))

          const discovered = []
          const sleep = ms => new Promise(r => setTimeout(r, ms))

          for (const trip of trips) {
            try {
              const places = await ctx.trips.getPlaces(trip.id)
              const { countries: codes } = analyzePlaces(places)
              for (const code of codes) {
                if (!existingCodes.has(code) && COUNTRY_DATA[code]) {
                  const tripDate = trip.start_date || null
                  await ctx.db.exec(
                    'INSERT OR IGNORE INTO stamps (country_code, source, first_visited, trip_id) VALUES (?, ?, ?, ?)',
                    [code, 'trip_scan', tripDate, trip.id]
                  )
                  existingCodes.add(code)
                  discovered.push({ code, name: COUNTRY_DATA[code].n, trip: trip.title, tripId: trip.id })
                }
              }
              await sleep(50)
            } catch (_e) {}
          }

          return { discovered, total: discovered.length }
        })
        return safeJson(200, result)
      },
    },

    // ── Re-verify: recompute classification for all trips against the
    // *current* boundary logic and diff it against persisted stamps, without
    // touching anything. Lets a border-classification bug fix (see README)
    // surface corrections instead of being stuck forever, while keeping scan's
    // "never silently rewrite a stamp" guarantee — nothing changes until the
    // user explicitly applies the diff via /reverify/apply. ─────────────────
    {
      method: 'GET', path: '/reverify', auth: true,
      async handler(req, ctx) {
        const result = await tryAttempt(async () => {
          const trips = await ctx.trips.listMine()
          const stamps = await ctx.db.query('SELECT country_code, trip_id, first_visited FROM stamps')
          const stampByCode = new Map(stamps.map(s => [s.country_code, s]))

          const currentCodes = new Map() // code -> earliest trip that still produces it
          for (const trip of trips) {
            try {
              const places = await ctx.trips.getPlaces(trip.id)
              const { countries } = analyzePlaces(places)
              for (const code of countries) {
                if (!currentCodes.has(code) || trip.id < currentCodes.get(code).id) currentCodes.set(code, trip)
              }
            } catch (_e) {}
          }

          const toAdd = [...currentCodes.keys()]
            .filter(code => !stampByCode.has(code) && COUNTRY_DATA[code])
            .map(code => ({ code, name: COUNTRY_DATA[code].n, trip: currentCodes.get(code).title, tripId: currentCodes.get(code).id }))

          const toRemove = stamps
            .filter(s => !currentCodes.has(s.country_code))
            .map(s => ({ code: s.country_code, name: COUNTRY_DATA[s.country_code]?.n || s.country_code, firstVisited: s.first_visited }))

          return { toAdd, toRemove, unchanged: stamps.length - toRemove.length }
        })
        return safeJson(200, result)
      },
    },

    // ── Apply a previously-shown /reverify diff. Requires the caller to pass
    // back exactly the codes they saw and confirmed — no implicit "apply
    // whatever is currently stale" to avoid a stale-diff race. ─────────────
    {
      method: 'POST', path: '/reverify/apply', auth: true,
      async handler(req, ctx) {
        const result = await tryAttempt(async () => {
          const addCodes = Array.isArray(req.body?.addCodes) ? req.body.addCodes : []
          const removeCodes = Array.isArray(req.body?.removeCodes) ? req.body.removeCodes : []

          let added = 0, removed = 0
          if (removeCodes.length) {
            const placeholders = removeCodes.map(() => '?').join(',')
            const r = await ctx.db.exec(`DELETE FROM stamps WHERE country_code IN (${placeholders})`, removeCodes)
            removed = r?.changes ?? removeCodes.length
          }
          if (addCodes.length) {
            const trips = await ctx.trips.listMine()
            for (const code of addCodes) {
              if (!COUNTRY_DATA[code]) continue
              let owningTrip = null
              for (const trip of trips) {
                try {
                  const places = await ctx.trips.getPlaces(trip.id)
                  const { countries } = analyzePlaces(places)
                  if (countries.includes(code) && (!owningTrip || trip.id < owningTrip.id)) owningTrip = trip
                } catch (_e) {}
              }
              await ctx.db.exec(
                'INSERT OR IGNORE INTO stamps (country_code, source, first_visited, trip_id) VALUES (?, ?, ?, ?)',
                [code, 'reverify', owningTrip?.start_date || null, owningTrip?.id || null]
              )
              added++
            }
          }
          return { added, removed }
        })
        return safeJson(200, result)
      },
    },

    // ── Country metadata (names, continents, collections) ──────────────────
    {
      method: 'GET', path: '/countries', auth: true,
      async handler(req, ctx) {
        const list = Object.entries(COUNTRY_DATA).map(([code, d]) => ({
          code, name: d.n, continent: d.c, continentName: CONTINENTS[d.c] || d.c,
        })).sort((a, b) => a.name.localeCompare(b.name))
        return safeJson(200, { countries: list, collections: COLLECTIONS })
      },
    },
  ],
})
