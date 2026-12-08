// Which clock each state / province is on, for winter 2026-27 (Nov 1 2026 to Mar 14 2027).
// `z` is the main zone, `split` a second zone part of it uses, `note` says where.

export type ZoneKey = "NST" | "AST" | "E" | "C" | "M" | "P" | "AK" | "HI";

export const GROUPS: { key: ZoneKey; tz: string; color: string; title: string; who: string }[] = [
  { key: "NST", tz: "America/St_Johns", color: "#f9a8d4", title: "Newfoundland", who: "Newfoundland island (NST)" },
  { key: "AST", tz: "America/Halifax", color: "#fdba74", title: "Atlantic", who: "NS, NB, PEI, Labrador (AST)" },
  { key: "E", tz: "America/Toronto", color: "#c4b5fd", title: "Eastern", who: "Ontario, Quebec, US East (EST) · Manitoba (MBT, new)" },
  { key: "C", tz: "America/Chicago", color: "#7dd3fc", title: "Central", who: "US Central (CST), Saskatchewan (CST) · Alberta (ABT, new) · NWT" },
  { key: "M", tz: "America/Denver", color: "#86efac", title: "Mountain", who: "US Mountain (MST), Arizona, Yukon · BC (PCT, new)" },
  { key: "P", tz: "America/Los_Angeles", color: "#fde68a", title: "Pacific", who: "Washington, Oregon, California, Nevada (PST)" },
  { key: "AK", tz: "America/Anchorage", color: "#fca5a5", title: "Alaska", who: "Alaska (AKST)" },
  { key: "HI", tz: "Pacific/Honolulu", color: "#d4d4d8", title: "Hawaii", who: "Hawaii (HST)" },
];

type Place = { name: string; z: ZoneKey; tz: string; split?: ZoneKey; note?: string };

const E = (name: string, extra: Partial<Place> = {}): Place => ({ name, z: "E", tz: "America/New_York", ...extra });
const C = (name: string, extra: Partial<Place> = {}): Place => ({ name, z: "C", tz: "America/Chicago", ...extra });
const M = (name: string, extra: Partial<Place> = {}): Place => ({ name, z: "M", tz: "America/Denver", ...extra });
const P = (name: string, extra: Partial<Place> = {}): Place => ({ name, z: "P", tz: "America/Los_Angeles", ...extra });

export const PLACES: Record<string, Place> = {
  // Canada
  NL: { name: "Newfoundland & Labrador", z: "NST", tz: "America/St_Johns", split: "AST", note: "Most of Labrador is on Atlantic time, 30 min behind the island." },
  NS: { name: "Nova Scotia", z: "AST", tz: "America/Halifax" },
  NB: { name: "New Brunswick", z: "AST", tz: "America/Halifax" },
  PE: { name: "Prince Edward Island", z: "AST", tz: "America/Halifax" },
  QC: { name: "Quebec", z: "E", tz: "America/Toronto", note: "Magdalen Islands and the far east coast are on Atlantic time." },
  ON: { name: "Ontario", z: "E", tz: "America/Toronto", split: "C", note: "Northwest Ontario (Kenora, Dryden, Fort Frances) is Central, 1 hr behind Ottawa. Thunder Bay is Eastern. Atikokan stays on EST all year." },
  MB: { name: "Manitoba", z: "E", tz: "America/Winnipeg", note: "NEW: stopped changing clocks Nov 1, 2026. Now Manitoba Standard Time (MBT, UTC−5), same as Ottawa all winter." },
  SK: { name: "Saskatchewan", z: "C", tz: "America/Regina", note: "Never changes clocks. Lloydminster follows Alberta (same time in winter)." },
  AB: { name: "Alberta", z: "C", tz: "America/Edmonton", note: "NEW: stopped changing clocks Nov 1, 2026. Now Alberta Time (ABT, UTC−6), 1 hr behind Ottawa in winter, 2 hrs in summer." },
  BC: { name: "British Columbia", z: "M", tz: "America/Vancouver", split: "C", note: "NEW: permanent Pacific time (PCT, UTC−7) since March 2026, 2 hrs behind Ottawa in winter. East Kootenays (Cranbrook, Golden) run on Alberta time." },
  YT: { name: "Yukon", z: "M", tz: "America/Whitehorse", note: "Fixed at UTC−7 year-round since 2020." },
  NT: { name: "Northwest Territories", z: "C", tz: "America/Edmonton", note: "NEW: stopped changing clocks with Alberta. UTC−6 year-round." },
  NU: { name: "Nunavut", z: "C", tz: "America/Chicago", split: "E", note: "Three zones: Iqaluit is Eastern, Rankin Inlet Central, Cambridge Bay Mountain." },
  // US
  ME: E("Maine"), NH: E("New Hampshire"), VT: E("Vermont"), MA: E("Massachusetts"), RI: E("Rhode Island"),
  CT: E("Connecticut"), NY: E("New York"), NJ: E("New Jersey"), PA: E("Pennsylvania"), DE: E("Delaware"),
  MD: E("Maryland"), DC: E("Washington DC"), VA: E("Virginia"), WV: E("West Virginia"), OH: E("Ohio"),
  NC: E("North Carolina"), SC: E("South Carolina"), GA: E("Georgia"),
  MI: E("Michigan", { split: "C", note: "4 Upper Peninsula counties on the Wisconsin border are Central." }),
  IN: E("Indiana", { split: "C", note: "Northwest (Gary) and southwest (Evansville) corners are Central." }),
  KY: E("Kentucky", { split: "C", note: "Western half (Bowling Green, Paducah) is Central." }),
  FL: E("Florida", { split: "C", note: "Panhandle west of the Apalachicola River (Pensacola, Panama City) is Central." }),
  TN: C("Tennessee", { split: "E", note: "East Tennessee (Knoxville, Chattanooga) is Eastern. Nashville and Memphis are Central." }),
  WI: C("Wisconsin"), IL: C("Illinois"), MN: C("Minnesota"), IA: C("Iowa"), MO: C("Missouri"), AR: C("Arkansas"),
  LA: C("Louisiana"), MS: C("Mississippi"), AL: C("Alabama"), OK: C("Oklahoma"),
  TX: C("Texas", { split: "M", note: "El Paso and the far west corner are Mountain." }),
  KS: C("Kansas", { split: "M", note: "4 western counties on the Colorado border are Mountain." }),
  NE: C("Nebraska", { split: "M", note: "Western panhandle (Scottsbluff, North Platte area) is Mountain." }),
  SD: C("South Dakota", { split: "M", note: "West half (Rapid City) is Mountain." }),
  ND: C("North Dakota", { split: "M", note: "Southwest corner (Dickinson) is Mountain." }),
  MT: M("Montana"), WY: M("Wyoming"), CO: M("Colorado"), UT: M("Utah"), NM: M("New Mexico"),
  AZ: { name: "Arizona", z: "M", tz: "America/Phoenix", note: "Never changes clocks (the Navajo Nation does). Same as Denver in winter, same as LA in summer." },
  ID: M("Idaho", { split: "P", note: "North panhandle (Coeur d'Alene) is Pacific." }),
  WA: P("Washington"), CA: P("California"),
  OR: P("Oregon", { split: "M", note: "Most of Malheur County on the Idaho border is Mountain." }),
  NV: P("Nevada", { note: "West Wendover on the Utah border is Mountain." }),
  AK: { name: "Alaska", z: "AK", tz: "America/Anchorage", note: "The far Aleutian Islands are 1 hr further behind." },
  HI: { name: "Hawaii", z: "HI", tz: "Pacific/Honolulu", note: "Never changes clocks." },
};
