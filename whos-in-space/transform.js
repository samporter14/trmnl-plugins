// Who's in Space: transform. Works in the default runtime (transform) and serverless node (run).
// Input: corquaid people-in-space.json (community-maintained; see README).
// days_in_space in the source = total spaceflight days BEFORE the current mission (per the source README).
// launched = start of the current mission, unix seconds. Flight day and career total are computed here.
var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var STATION_ORDER = { 'ISS': 0, 'Tiangong': 1 };

function pretty(sec) {
  var d = new Date(sec * 1000);
  if (isNaN(d.getTime())) return '';
  return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
}
function stationOf(p) {
  if (p.iss === true) return 'ISS';
  var sc = String(p.spacecraft || '').toLowerCase();
  if (sc.indexOf('shenzhou') === 0 || sc.indexOf('tianzhou') === 0 || String(p.agency || '') === 'CMSA') return 'Tiangong';
  return 'Free flight';
}
function stationLong(s) {
  if (s === 'ISS') return 'International Space Station';
  if (s === 'Tiangong') return 'Tiangong space station';
  return 'Free-flying spacecraft';
}

function transform(input) {
  input = input || {};
  var d = input.IDX_0 !== undefined ? input.IDX_0 : input;
  var out = { total: 0, stations: [], crafts: [], expedition: '', error: '' };
  var people = d && Array.isArray(d.people) ? d.people : null;
  if (!people) { out.error = 'Could not load the people-in-space list'; return out; }
  var now = Date.now();
  var byCraft = {};
  people.forEach(function (p) {
    var key = String(p.spacecraft || 'Unknown spacecraft');
    var launched = Number(p.launched) || 0;
    var up = launched ? Math.max(0, Math.floor((now - launched * 1000) / 86400000)) : null;
    var prior = Number(p.days_in_space) || 0;
    if (!byCraft[key]) byCraft[key] = { name: key, station: stationOf(p), launched: launched, launched_text: pretty(launched), flight_day: up === null ? null : up + 1, people: [] };
    if (launched && (!byCraft[key].launched || launched < byCraft[key].launched)) {
      byCraft[key].launched = launched; byCraft[key].launched_text = pretty(launched); byCraft[key].flight_day = up + 1;
    }
    byCraft[key].people.push({
      name: String(p.name || ''),
      position: String(p.position || ''),
      commander: /commander/i.test(String(p.position || '')),
      agency: String(p.agency || ''),
      country: String(p.country || ''),
      first_flight: prior === 0,
      career_days: up === null ? null : prior + up
    });
  });
  var crafts = Object.keys(byCraft).map(function (k) { return byCraft[k]; });
  crafts.forEach(function (c) {
    c.people.sort(function (a, b) { return (b.commander ? 1 : 0) - (a.commander ? 1 : 0); });
    c.count = c.people.length;
    c.names = c.people.map(function (p) { return p.name; }).join(', ');
  });
  crafts.sort(function (a, b) {
    var sa = STATION_ORDER[a.station] === undefined ? 9 : STATION_ORDER[a.station];
    var sb = STATION_ORDER[b.station] === undefined ? 9 : STATION_ORDER[b.station];
    return sa - sb || a.launched - b.launched;
  });
  var st = {};
  crafts.forEach(function (c) {
    if (!st[c.station]) { st[c.station] = { name: c.station, long_name: stationLong(c.station), count: 0 }; out.stations.push(st[c.station]); }
    st[c.station].count += c.count;
    delete c.launched;
  });
  out.crafts = crafts;
  out.total = people.length;
  if (d.iss_expedition && st.ISS) out.expedition = 'ISS Expedition ' + d.iss_expedition;
  return out;
}

async function run(input) { return transform(input); }
