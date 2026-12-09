// Postcard from Mars. Input: IDX_0/IDX_1 (or one bare feed). Curiosity feed has items[], Perseverance feed has images[].
// Shows the most recently TAKEN raw image among the newest published entries (not a live view).
var MO = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var NAV = ['Navigation Camera', 'Navcam'], FH = ['Front Hazard Avoidance Camera', 'Front Hazcam'], RH = ['Rear Hazard Avoidance Camera', 'Rear Hazcam'];
var CAMS = { NAV_LEFT_B: NAV, NAV_RIGHT_B: NAV, NAV_LEFT_A: NAV, NAV_RIGHT_A: NAV, NAVCAM_LEFT: NAV, NAVCAM_RIGHT: NAV,
  MAST_LEFT: ['Mast Camera', 'Mastcam'], MAST_RIGHT: ['Mast Camera', 'Mastcam'], MCZ_LEFT: ['Mastcam-Z', 'Mastcam-Z'], MCZ_RIGHT: ['Mastcam-Z', 'Mastcam-Z'],
  FHAZ_LEFT_B: FH, FHAZ_RIGHT_B: FH, FRONT_HAZCAM_LEFT_A: FH, FRONT_HAZCAM_RIGHT_A: FH,
  RHAZ_LEFT_B: RH, RHAZ_RIGHT_B: RH, REAR_HAZCAM_LEFT: RH, REAR_HAZCAM_RIGHT: RH,
  MAHLI: ['Mars Hand Lens Imager', 'MAHLI'], SHERLOC_WATSON: ['SHERLOC WATSON Camera', 'WATSON'] };
function side(id) { return id.indexOf('LEFT') >= 0 ? 'Left ' : (id.indexOf('RIGHT') >= 0 ? 'Right ' : ''); }
function toMs(s) { s = String(s || ''); if (!s) return NaN; if (s.indexOf('Z') < 0 && s.indexOf('+') < 0) s += 'Z'; return Date.parse(s); }
function day(ms, off) { var d = new Date(ms + off * 1000); return MO[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear(); }
function ago(ms, now) { var h = Math.floor((now - ms) / 3600000); if (h < 1) return 'less than an hour ago'; if (h < 36) return h + (h === 1 ? ' hour ago' : ' hours ago'); return Math.round(h / 24) + ' days ago'; }
function marsTime(s) { s = String(s || ''); var i = s.indexOf('M'); return i > 0 && s.length >= i + 6 ? s.slice(i + 1, i + 6) : ''; }
function msl(fd) { return (fd.items || []).filter(function (i) { return i && !i.is_thumbnail && (i.https_url || i.url) && CAMS[i.instrument]; }).map(function (i) {
  return { rover: 'Curiosity', sol: i.sol, cam: i.instrument, ms: toMs(i.date_taken), full: (i.extended || {}).sample_type === 'full', image: i.https_url || i.url, credit: i.image_credit || 'NASA/JPL-Caltech', mt: marsTime((i.extended || {}).lmst) }; }); }
function m20(fd) { return (fd.images || []).filter(function (i) { return i && i.image_files && i.camera && CAMS[i.camera.instrument] && String(i.sample_type || '').toLowerCase() !== 'thumbnail'; }).map(function (i) {
  var f = i.image_files; return { rover: 'Perseverance', sol: i.sol, cam: i.camera.instrument, ms: toMs(i.date_taken_utc), full: String(i.sample_type || '').toLowerCase() === 'full', image: f.large || f.medium || f.full_res, credit: i.credit || 'NASA/JPL-Caltech', mt: marsTime(i.date_taken_mars) }; }); }
function run(input) {
  input = input || {}; var t = input.trmnl || {};
  var f = (t.plugin_settings && t.plugin_settings.custom_fields_values) || {};
  var off = parseInt((t.user && t.user.utc_offset) || 0, 10) || 0, now = Date.now();
  var r = String(f.rover || 'newest').toLowerCase(), onlyC = r.indexOf('curiosity') >= 0, onlyP = r.indexOf('perseverance') >= 0;
  var feeds = []; if (input.items || input.images) feeds.push(input);
  ['IDX_0', 'IDX_1'].forEach(function (k) { if (input[k] && typeof input[k] === 'object') feeds.push(input[k]); });
  var all = []; feeds.forEach(function (fd) { all = all.concat(msl(fd), m20(fd)); });
  all = all.filter(function (p) { return !isNaN(p.ms) && !(onlyC && p.rover !== 'Curiosity') && !(onlyP && p.rover !== 'Perseverance'); });
  all.sort(function (a, b) { if (b.ms !== a.ms) return b.ms - a.ms; if (a.full !== b.full) return a.full ? -1 : 1; return a.cam < b.cam ? -1 : 1; });
  var p = all.filter(function (x) { return x.full; })[0] || all[0];
  if (!p) return { photo: null, other: null, error: 'No recent raw photo from ' + (onlyC ? 'Curiosity' : onlyP ? 'Perseverance' : 'Curiosity or Perseverance') + ' on the NASA feed' };
  var o = (onlyC || onlyP) ? null : all.filter(function (x) { return x.rover !== p.rover; })[0];
  var c = CAMS[p.cam];
  return { error: '', other: o ? { rover: o.rover, sol: o.sol, date: day(o.ms, off) } : null,
    photo: { rover: p.rover, sol: p.sol, camera: side(p.cam) + c[0], camera_short: c[1], date: day(p.ms, off), ago: ago(p.ms, now), mars_time: p.mt, image: p.image, credit: p.credit } };
}
