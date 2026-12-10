// Live Seismograph: transform (TRMNL serverless Node).
//
// Input 1: USGS "M4.5+ earthquakes, past day" GeoJSON feed (polling URL).
//   Output: the single largest event, for a one-line caption under the drum plot.
// Input 2 (best effort): a HEAD request for the chosen station's USGS drum plot PNG.
//   When USGS has no data for a station it publishes a small "Data Not Available" PNG
//   (about 29 KB on 2026-12-08; every live plot was 66 KB or more). A file under 45 KB is
//   reported as station_offline so the screen can say so instead of drawing an empty frame.
//   If the HEAD request fails or is not allowed, nothing is claimed (station_check = "unknown").
//
// Honesty rules: magnitude, place and time are USGS's own fields. The caption never claims that
// this quake caused any particular wiggle on the plot.

var OFFLINE_BYTES = 45000;

// Stations with a USGS drum plot: code -> [network, USGS place name].
// From USGS heliplot pages (virtual_network=ANSS and GSN), 220 stations, 2026-12-08.
var STATIONS = {
  AAK: ["II", "Ala Archa, Kyrgyzstan"],
  AAM: ["US", "Ann Arbor, Michigan, USA"],
  ABPO: ["II", "Ambohimpanompo, Madagascar"],
  ACSO: ["US", "Alum Creek State Park, Ohio, USA"],
  ADK: ["IU", "Adak, Aleutian Islands, Alaska"],
  AFI: ["IU", "Afiamalu, Samoa"],
  AGMN: ["US", "Agassiz National Wildlife Refuge, Minnesota, USA"],
  AHID: ["US", "Auburn Hatchery, Idaho, USA"],
  ALE: ["II", "Alert, NU, Canada"],
  AMTX: ["US", "Amarillo, Texas, USA"],
  ANMO: ["IU", "Albuquerque, New Mexico, USA"],
  ANTO: ["IU", "Ankara, Turkey"],
  ANWB: ["CU", "North Barbuda Island"],
  ARTI: ["II", "Arti, Russia"],
  ASCN: ["II", "Butt Crater, Ascension Island"],
  BBGH: ["CU", "Gun Hill, Barbados"],
  BBSR: ["IU", "Bermuda Institute of Ocean Sciences, St George's Bermuda"],
  BCIP: ["CU", "Isla Barro Colorado, Panama"],
  BCX: ["NE", "Chestnut Hill, MA, USA"],
  BDFB: ["GT", "Brasilia, Distrito Federal, Brazil"],
  BFO: ["II", "Black Forest Observatory, Schiltach, Germany"],
  BILL: ["IU", "Bilibino, Russia"],
  BINY: ["US", "Binghamton, New York, USA"],
  BJT: ["IC", "Baijiatuan, Beijing, China"],
  BLA: ["US", "Blacksburg, Virginia, USA"],
  BMO: ["US", "Blue Mountains Array (Baker), Oregon, USA"],
  BORG: ["II", "Borgarfjordur, Asbjarnarstadir, Iceland"],
  BORK: ["II", "Burabay, Kazakhstan"],
  BOSA: ["GT", "Boshof, South Africa"],
  BOZ: ["US", "Bozeman, Montana, USA"],
  BRAL: ["US", "Brewton, Alabama, USA"],
  BW06: ["US", "Boulder Array Site 6 (Pinedale Array Site 6), Wyoming, USA"],
  CASY: ["IU", "Casey, Antarctica"],
  CBKS: ["US", "Cedar Bluff, Kansas, USA"],
  CBN: ["US", "Corbin (Fredericksburg Observatory), Virginia, USA"],
  CCM: ["IU", "Cathedral Cave, Missouri, USA"],
  CHTO: ["IU", "Chiang Mai, Thailand"],
  CMLA: ["II", "Cha de Macela, Sao Miguel Island, Azores"],
  COCO: ["II", "West Island, Cocos (Keeling) Islands"],
  COLA: ["IU", "College Outpost, Alaska, USA"],
  COR: ["IU", "Corvallis, Oregon, USA"],
  CPUP: ["GT", "Villa Florida, Paraguay"],
  CTAO: ["IU", "Charters Towers, Australia"],
  DAV: ["IU", "Davao, Philippines"],
  DBIC: ["GT", "Dimbokro, Ivory Coast"],
  DGAR: ["II", "Diego Garcia, Chagos Islands, Indian Ocean"],
  DGMT: ["US", "Dagmar, Montana, USA"],
  DLMT: ["IW", "Dillon, Montana, USA"],
  DUG: ["US", "Dugway, Tooele County, Utah, USA"],
  DWPF: ["IU", "Disney Wilderness Preserve, Florida, USA"],
  ECSD: ["US", "EROS Data Center, Sioux Falls, South Dakota, USA"],
  EFI: ["II", "Mount Kent, East Falkland Island"],
  EGAK: ["US", "Eagle, Central Alaska, Alaska, USA"],
  EGMT: ["US", "Eagleton, Montana, USA"],
  ELK: ["US", "Elko, Nevada, USA"],
  EMMW: ["NE", "Machias, ME, USA"],
  ENH: ["IC", "Enshi, Hubei Province, China"],
  ERM: ["II", "Erimo, Hokkaido Island, Japan"],
  ERPA: ["US", "Erie, Pennsylvania, USA"],
  ESK: ["II", "Eskdalemuir, Scotland, UK"],
  EYMN: ["US", "Ely, Minnesota, USA"],
  FFC: ["II", "Flin Flon, Canada"],
  FLWY: ["IW", "Flagg Ranch, Wyoming, USA"],
  FUNA: ["IU", "Funafuti, Tuvalu"],
  FURI: ["IU", "Mt. Furi, Ethiopia"],
  FXWY: ["IW", "Fox Creek, Wyoming, USA"],
  GLMI: ["US", "Grayling, Michigan, USA"],
  GNI: ["IU", "Garni, Armenia"],
  GOGA: ["US", "Godfrey, Georgia, USA"],
  GRFO: ["IU", "Grafenberg, Germany"],
  GRGR: ["CU", "Grenville, Grenada"],
  GRTK: ["CU", "Grand Turk, Turks and Caicos Islands"],
  GTBY: ["CU", "Guantanamo Bay, Cuba"],
  GUMO: ["IU", "Guam, Mariana Islands"],
  HDIL: ["US", "Hopedale, Illinois, USA"],
  HIA: ["IC", "Hailar, Neimenggu Autonomous Region, China"],
  HKT: ["IU", "Hockley, Texas, USA"],
  HLID: ["US", "Hailey, Idaho, USA"],
  HNH: ["NE", "Hanover, NH, USA"],
  HNR: ["IU", "Honiara, Solomon Islands"],
  HOPE: ["II", "Hope Point, South Georgia Island"],
  HRV: ["IU", "Adam Dziewonski Observatory (Oak Ridge), Massachusetts, USA"],
  HWUT: ["US", "Hardware Ranch, Cache County, Utah, USA"],
  IMW: ["IW", "Indian Meadow, Wyoming, USA"],
  INCN: ["IU", "Inchon, Republic of Korea"],
  ISCO: ["US", "Idaho Springs, Colorado, USA"],
  JCT: ["US", "Junction, Texas, USA"],
  JFWS: ["US", "Near Bowden and Sunny Slope Rds, Wisconsin, USA"],
  JOHN: ["IU", "Johnston Island, USA"],
  JTS: ["II", "Las Juntas de Abangares, Costa Rica"],
  JZAX: ["II", "Jizzax, Uzbekistan"],
  KAPI: ["II", "Kappang, Sulawesi, Indonesia"],
  KBS: ["IU", "Ny-Alesund, Spitzbergen, Norway"],
  KDAK: ["II", "Kodiak Island, Alaska, USA"],
  KEV: ["IU", "Kevo, Finland"],
  KIEV: ["IU", "Kiev, Ukraine"],
  KIP: ["IU", "Kipapa, Hawaii, USA"],
  KIV: ["II", "Kislovodsk, Russia"],
  KMBO: ["IU", "Kilima Mbogo, Kenya"],
  KMI: ["IC", "Kunming, Yunnan Province, China"],
  KNTN: ["IU", "Kanton, Kiritibati"],
  KONO: ["IU", "Kongsberg, Norway"],
  KSU1: ["US", "Kansas State University--Konza Prairie, Kansas, USA"],
  KURK: ["II", "Kurchatov, Kazakhstan"],
  KVTX: ["US", "Kingsville, Texas, USA"],
  KWJN: ["II", "Gagan, Kwajalein Atoll, Marshall Islands"],
  LAO: ["US", "LASA Array, Montana, USA"],
  LBNH: ["US", "Lisbon, New Hampshire, USA"],
  LBTB: ["GT", "Lobatse, Botswana"],
  LCO: ["IU", "Las Campanas Astronomical Observatory, Chile"],
  LKWY: ["US", "Lake (Yellowstone--Lake), Yellowstone National Park, Wyoming"],
  LOHW: ["IW", "Long Hollow, Wyoming USA"],
  LONY: ["US", "Lake Ozonia, New York, USA"],
  LPAZ: ["GT", "La Paz, Bolivia"],
  LRAL: ["US", "Lakeview Retreat, Alabama, USA"],
  LSA: ["IC", "Tibet, China"],
  LSZ: ["IU", "Lusaka, Zambia"],
  LVZ: ["II", "Lovozero, Russia"],
  MA2: ["IU", "Magadan, Russia"],
  MACI: ["IU", "Morro de la Arena, Canary Islands"],
  MAJO: ["IU", "Matsushiro, Japan"],
  MAKZ: ["IU", "Makanchi, Kazakhstan"],
  MBAR: ["II", "Mbarara, Uganda"],
  MBWA: ["IU", "Marble Bar, Western Australia"],
  MCWV: ["US", "Mont Chateau, West Virginia, USA"],
  MDJ: ["IC", "Mudanjiang, Heilongjiang Province, China"],
  MFID: ["IW", "Near Browns Crk and Slater Flat Rd, Idaho, USA"],
  MIAR: ["US", "Mount Ida, Arkansas, USA"],
  MIDW: ["IU", "Midway Island, USA"],
  MNTX: ["US", "Cornudas Mountains, Texas, USA"],
  MOOW: ["IW", "Moose Ponds, Wyoming, USA"],
  MSEY: ["II", "Mahe, Seychelles"],
  MSO: ["US", "Missoula, Montana, USA"],
  MSVF: ["II", "Monasavu, Fiji"],
  MTDJ: ["CU", "Mount Denham, Jamaica"],
  MVCO: ["US", "Mesa Verde, Colorado, USA"],
  NATX: ["US", "Nacogdoches, Texas, USA"],
  NEW: ["US", "Newport, Washington, USA"],
  NHSC: ["US", "New Hope, South Carolina, USA"],
  NIL: ["II", "Nilore, Pakistan"],
  NLWA: ["US", "Neilton Lookout, Washington, USA"],
  NNA: ["II", "Nana, Peru"],
  NWAO: ["IU", "Narrogin, Australia"],
  OBN: ["II", "Obninsk, Russia"],
  OGNE: ["US", "Ogallala, Nebraska, USA"],
  OTAV: ["IU", "Otavalo, Ecuador"],
  PAB: ["IU", "San Pablo, Spain"],
  PALK: ["II", "Pallekele, Sri Lanka"],
  PAYG: ["IU", "Puerto Ayora, Galapagos Islands"],
  PET: ["IU", "Petropavlovsk, Russia"],
  PFO: ["II", "Pinon Flat, California, USA"],
  PKME: ["US", "Peaks-Kenny State Park, Maine, USA"],
  PLCA: ["GT", "Paso Flores, Argentina"],
  PLID: ["IW", "Pearl Lake, Idaho, USA"],
  PMG: ["IU", "Port Moresby, New Guinea"],
  PMSA: ["IU", "Palmer Station, Antarctica"],
  POHA: ["IU", "Pohakuloa, Hawaii, USA"],
  PTCN: ["IU", "Pitcairn Island, South Pacific"],
  QIZ: ["IC", "Qiongzhong, Hainan Province, China"],
  QSPA: ["IU", "South Pole Remote Earth Science Observatory (Quiet Zone)"],
  RAO: ["IU", "Raoul, Kermadec Islands"],
  RAR: ["IU", "Rarotonga, Cook Islands"],
  RAYN: ["II", "Ar Rayn, Saudi Arabia"],
  RCBR: ["IU", "Riachuelo, Brazil"],
  RLMT: ["US", "Red Lodge, Montana, USA"],
  RPN: ["II", "Rapanui, Easter Island, Chile"],
  RSSD: ["IU", "Black Hills, South Dakota, USA"],
  SACV: ["II", "Santiago Island, Cape Verde"],
  SAML: ["IU", "Samuel, Brazil"],
  SBA: ["IU", "Scott Base, Antarctica"],
  SCIA: ["US", "State Center, Iowa, USA"],
  SDCO: ["US", "Great Sand Dunes National Park, Colorado, USA"],
  SDDR: ["CU", "Presa de Sabenta, Dominican Republic"],
  SDV: ["IU", "Santo Domingo, Venezuela"],
  SFJD: ["IU", "Sondre Stromfjord, Greenland"],
  SHEL: ["II", "Horse Pasture, St. Helena Island"],
  SIMI: ["II", "Simiganj, Tajikistan"],
  SJG: ["IU", "San Juan, Puerto Rico"],
  SLBS: ["IU", "Sierra la Laguna Baja California Sur, Mexico"],
  SNOW: ["IW", "Snow King Mountain, Wyoming, USA"],
  SNZO: ["IU", "South Karori, New Zealand"],
  SSE: ["IC", "Shanghai, China"],
  SSPA: ["IU", "Standing Stone, Pennsylvania"],
  SUR: ["II", "Sutherland, South Africa"],
  TARA: ["IU", "Tarawa Island, Republic of Kiribati"],
  TATO: ["IU", "Taipei, Taiwan"],
  TAU: ["II", "Hobart, Tasmania, Australia"],
  TEIG: ["IU", "Tepich, Yucatan, Mexico"],
  TGUH: ["CU", "Tegucigalpa, Honduras"],
  TIXI: ["IU", "Tiksi, Russia"],
  TLY: ["II", "Talaya, Russia"],
  TPAW: ["IW", "Teton Pass, Wyoming, USA"],
  TPNV: ["US", "Topopah Spring, Nevada, USA"],
  TRIS: ["IU", "Tristan da Cunha"],
  TRQA: ["IU", "Tornquist, Argentina"],
  TRY: ["NE", "Troy, NY, USA"],
  TSUM: ["IU", "Tsumeb, Namibia"],
  TUC: ["IU", "Tucson, Arizona"],
  TZTN: ["US", "Tazewell, Tennessee, USA"],
  ULN: ["IU", "Ulaanbaatar, Mongolia"],
  UOSS: ["II", "Univ. of Sharjah, Sharjah, United Arab Emirates"],
  VBMS: ["US", "Vicksburg, Mississippi"],
  VNDA: ["GT", "Dry Valley, Vanda, Antarctica"],
  VT1: ["NE", "Waterbury, VT"],
  WAKE: ["IU", "Wake Island"],
  WCI: ["IU", "Wyandotte Cave, Indiana, USA"],
  WES: ["NE", "Weston Observatory, Weston, MA, USA"],
  WMOK: ["US", "Wichita Mountains, Oklahoma, USA"],
  WMQ: ["IC", "Urumqi, Xinjiang Province, China"],
  WRAB: ["II", "Tennant Creek, NT, Australia"],
  WRAK: ["US", "Wrangell Island, Southeastern Alaska, Alaska, USA"],
  WSPT: ["NE", "Westport, CT, USA"],
  WUAZ: ["US", "Wupatki, Arizona, USA"],
  WVL: ["NE", "Waterville, ME, USA"],
  WVOR: ["US", "Wild Horse Valley, Oregon, USA"],
  WVT: ["IU", "Waverly, Tennessee, USA"],
  XAN: ["IC", "Xi'an, China"],
  XMAS: ["IU", "Kiritimati Island, Republic of Kiribati"],
  YAK: ["IU", "Yakutsk, Russia"],
  YSS: ["IU", "Yuzhno Sakhalinsk, Russia"]
};

function fields(input) {
  var t = (input && input.trmnl) || {};
  return (t.plugin_settings && t.plugin_settings.custom_fields_values) || {};
}

function largestQuake(d) {
  if (d && d.IDX_0) d = d.IDX_0;
  var feats = (d && Array.isArray(d.features)) ? d.features : null;
  if (!feats) return { quake_ok: false };
  var best = null, n = 0;
  feats.forEach(function (f) {
    var p = f && f.properties;
    if (!p || p.type !== "earthquake" || typeof p.mag !== "number") return;
    n++;
    if (!best || p.mag > best.mag) best = p;
  });
  var out = { quake_ok: true, quake_count: n };
  if (best) {
    out.quake = {
      mag: (Math.round(best.mag * 10) / 10).toFixed(1),
      place: String(best.place || "Unknown location").slice(0, 80),
      time_s: Math.round(best.time / 1000)
    };
  }
  return out;
}

async function stationCheck(code) {
  if (!/^[A-Z0-9]{2,5}$/.test(code) || typeof fetch !== "function") return { station_check: "unknown" };
  var url = "https://earthquake.usgs.gov/static/earthquake-network-operations/Seismic_Data/telemetry_data/" + code + ".png";
  try {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 5000) : null;
    var r = await fetch(url, { method: "HEAD", signal: ctl ? ctl.signal : undefined });
    if (timer) clearTimeout(timer);
    if (r.status === 404 || r.status === 403) return { station_check: "missing" };
    var len = parseInt(r.headers.get("content-length") || "", 10);
    var mod = r.headers.get("last-modified");
    var out = { station_check: "ok" };
    if (mod) { var t = Date.parse(mod); if (!isNaN(t)) out.plot_updated_s = Math.round(t / 1000); }
    if (!isNaN(len) && len < OFFLINE_BYTES) out.station_check = "offline";
    return out;
  } catch (e) {
    return { station_check: "unknown" };
  }
}

async function run(input) {
  var out = largestQuake(input);
  var code = String(fields(input).station || "AAM").trim().toUpperCase() || "AAM";
  var info = STATIONS[code];
  out.station_code = code;
  out.station_net = info ? info[0] : "";
  out.station_place = info ? info[1] : "";
  var chk = await stationCheck(code);
  for (var k in chk) out[k] = chk[k];
  return out;
}
