// Wastewater Watch: transform (TRMNL serverless Node, no dependencies).
//
// The "Data source" setting picks one reader below. Each reader turns its own feed into the same shape, and transform()
// turns that into what the templates print. There are two kinds of source:
//
//   Rated by the publisher (CDC, Pennsylvania, Chicago, Canada). Values and categories are the publisher's own fields.
//
//   Amounts only (University of Michigan lab, Washington, Colorado). The screen shows the middle sample of each week and
//   says where it falls among the same plant's weeks over the past year: the lowest quarter, the middle half or the highest
//   quarter. Canada's public health agency cuts at the same two points. It is our calculation, and the screen says so.
//
// Honesty rules: no smoothing, no interpolation. Missing weeks stay missing. A week in which nothing was detected is
// marked as such, and an amount below the detection limit is never printed as if it had been measured.

var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var VIRUSES = [   // key: the lab target in lower case. cdc, ca: names in those feeds. Pennsylvania and Chicago write them as the screen does.
  { key: "sars-cov-2", cdc: "SARS-CoV-2", ca: "covN2", name: "SARS-CoV-2", disease: "COVID-19" },
  { key: "fluav", cdc: "Influenza A virus", ca: "fluA", name: "Influenza A", disease: "" },
  { key: "rsv", cdc: "RSV", ca: "rsv", name: "RSV", disease: "" }
];
var LEVELS = ["Very Low", "Low", "Moderate", "High", "Very High"];        // the five WVAL categories, in order
var CITY_LEVELS = ["Minimal", "Low", "Moderate", "High", "Very High"];    // Chicago's
var QUARTERS = ["Bottom 25%", "Middle 50%", "Top 25%"];
var WEEKS = 8;            // weeks in each chart
var YEAR_WEEKS = 52;      // amounts are compared with this many weeks of the same plant...
var ENOUGH_WEEKS = 26;    // ...and only once it has this many
var STALE_DAYS = 14;      // CDC posts on Fridays for the week ending the Saturday before (6 days)
var STEADY_DAYS = 14;     // CDC's default site may be this far behind the county's newest data
var SITES_LISTED = 3;     // other CDC sites named on screen before "+N more"
var DAY = 86400000;
var COLORADO_NONE = 600;  // Colorado stores a sample below its detection limit (1,200 copies per liter) as half that limit
var COLORADO_NAMES = {    // its three Metro samples are named as on the state's web page
  "CO Springs - Combined": "Colorado Springs", "Upper Blue SD - Breckenridge": "Breckenridge",
  "Highlands Ranch Water and Sanitation District": "Highlands Ranch", "Metro Wastewater RWHTF - CC": "Denver metro (Clear Creek)",
  "Metro Wastewater RWHTF - NTP": "Denver metro (NTP)", "Metro Wastewater RWHTF - PRC": "Denver metro (Platte/Central)"
};
var CANADA_WEEKLY = "https://health-infobase.canada.ca/src/data/wastewater/wastewater_aggregate.csv";   // 8.8 MB
var CANADA_ROW = 300, CANADA_YEAR = 70000;   // bytes, with room to spare: the longest row has 244, the longest year of a place 49,300
var KINDS_OF_PLACE = [                       // in the order of that file. column: only this kind and those above it fill it
  { key: "Site", column: "site", text: "one sampling site" }, { key: "City", column: "city", text: "city average" },
  { key: "Province", column: "province", text: "average of its sites" }, { key: "Canada", text: "national average" }
];
var UM_PLANTS = {         // CDC's site numbers for the plants the University of Michigan lab samples; the README says how they were matched
  "954": "Ann Arbor", "794": "Flint", "845": "Jackson", "896": "Mt. Clemens", "888": "Tecumseh", "2251": "Wixom", "966": "Ypsilanti"
};

// How each source is named and explained on screen. files: how many of its addresses hold the data itself.
// bars: what the bars are, where they are amounts. ours: the source gives amounts only, and the comparison is our own.
// columns: what a data file must have, as a file still arrives after its publisher has renamed a column.
var SOURCES = {
  cdc: {
    read: readCdc, files: 1, short: "CDC", bar: "CDC wastewater levels", service: "CDC's data service", hollow: "no positive samples",
    lines: "CDC's cut-offs, which differ by virus",
    about: "WVAL, CDC's Wastewater Viral Activity Level, compares virus RNA with a low baseline. It is not a case count. Recent weeks can change."
  },
  um: {
    read: readMichigan, files: 3, short: "U-M lab", bar: "U-M lab wastewater results", service: "CDC's data service", hollow: "few or no positives",
    ours: true, bars: "the week's middle sample, in gene copies per person per day"
  },
  pa: {
    read: readPennsylvania, files: 1, short: "PA Health", bar: "Pennsylvania wastewater levels", service: "Pennsylvania's data service",
    hollow: "mostly too low to measure", lines: "the state's cut-offs, which differ by virus and can differ from CDC's",
    about: "WVAL, the Wastewater Viral Activity Level, compares virus RNA with a low baseline. It is not a case count."
  },
  chi: {
    read: readChicago, files: 1, short: "Chicago", bar: "Chicago wastewater levels", service: "Chicago's data service",
    hollow: "no virus detected", lines: "the city's cut-offs, which differ by virus and can differ from CDC's",
    about: "VAL, the city's Viral Activity Level, compares the week's average with a baseline from the recent past. It is not a case count."
  },
  wa: {
    read: readWashington, files: 1, short: "WA Health", bar: "Washington wastewater results", service: "Washington's data file",
    hollow: "few or no positives", ours: true, bars: "the week's middle sample, in gene copies per person per day",
    columns: ["Site Name", "County", "PCR Pathogen Target", "Sample Collection Date", "Normalized Pathogen Concentration (gene copies/person/day)"]
  },
  co: {
    read: readColorado, files: 1, short: "CDPHE", bar: "Colorado wastewater results", service: "Colorado's data service",
    hollow: "few or no positives", ours: true, bars: "the week's middle sample, in gene copies per liter, not corrected for rain"
  },
  ca: {
    read: readCanada, files: 1, short: "PHAC", bar: "Canada wastewater levels", service: "Canada's data file", hollow: "not detected",
    lines: "the agency's 25th and 75th percentiles of the past year", bars: "the weekly average, in copies per mL",
    about: "The level also counts the recent trend. It is not a case count.",
    columns: ["Location", "grouping", "measureid", "weekStart", "Viral_Activity_Level", "latestLevel"]
  }
};

// ---------- input ----------

function customFields(input) {
  var t = input.trmnl || {};
  return (t.plugin_settings && t.plugin_settings.custom_fields_values) || {};
}

// One entry per polling address, in order: its rows, or null when it gave no usable answer.
function answers(input) {
  var keys = Object.keys(input).filter(function (k) { return /^IDX_\d+$/.test(k); });
  keys.sort(function (a, b) { return a.slice(4) - b.slice(4); });
  return (keys.length ? keys.map(function (k) { return input[k]; }) : [input]).map(function (v) {
    if (v && Array.isArray(v.features)) return v.features.map(function (x) { return x.attributes; });   // ArcGIS
    if (v && Array.isArray(v.data)) v = v.data;
    return Array.isArray(v) ? (Array.isArray(v[0]) ? table(v) : v) : null;
  });
}
function table(lines) {   // a CSV file arrives as rows of cells, the header first
  return lines.slice(1).map(function (cells) {
    var row = {};
    lines[0].forEach(function (name, i) { row[name] = cells[i]; });
    return row;
  });
}

// ---------- text, dates and numbers ----------

function dayNum(d) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || "");
  return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : NaN;
}
function isoDay(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
function daysAfter(d, n) { return isoDay(dayNum(d) + n); }
function weekEnd(d) {   // CDC (MMWR) weeks run Sunday to Saturday
  var n = dayNum(d);
  return isoDay(n + (6 - new Date(n * DAY).getUTCDay()));
}
function pretty(d) {
  var m = /^\d{4}-(\d{2})-(\d{2})/.exec(d || "");
  return m ? MONTHS[m[1] - 1] + " " + (+m[2]) : "";
}
function thousands(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
function people(p, short) {
  var n = parseFloat(p);
  if (!isFinite(n)) return "";
  if (!short) return thousands(n);
  if (n >= 1e6) return (Math.round(n / 1e5) / 10) + "M";
  return n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n));
}
function wvalText(v) {   // as published, with two decimals at most; four-digit and larger values are shortened to fit
  var n = parseFloat(v);
  if (!isFinite(n)) return "";
  if (n < 1000) return /\.\d{3}/.test(v) ? n.toFixed(2) : String(v);
  return n < 1e6 ? thousands(n) : (n / 1e6).toFixed(1) + "M";
}
function amountText(n) {   // two or three figures, as PCR amounts are not more exact than that
  if (n < 10) return n.toFixed(2);
  var unit = n >= 999.5e6 ? 1e9 : n >= 999.5e3 ? 1e6 : n >= 1e3 ? 1e3 : 1, v = n / unit;
  return v.toFixed(v >= 99.95 ? 0 : 1) + { 1: "", 1e3: "k", 1e6: "M", 1e9: "B" }[unit];
}
function countText(found, all) { return all ? found + " of " + all + (all === 1 ? " sample" : " samples") + " positive" : ""; }
function siteNum(s) { return String(s || "").replace(/^ID:\s*/i, "").trim(); }
function countyKey(s) {   // "St. Louis County" = "Saint Louis", "DuPage" = "Du Page"
  return String(s || "").toLowerCase().normalize("NFD").replace(/\s+(county|parish|borough)\s*$/, "")
    .replace(/[^a-z]/g, "").replace(/saint/g, "st");
}
function titleCase(s) {
  return s.replace(/[a-z][^\s]*/gi, function (w, i) {
    if (i > 0 && /^of$/i.test(w)) return "of";
    if (/^u\.s\.$/i.test(w)) return "U.S.";
    return w.charAt(0).toUpperCase() + w.slice(1);
  });
}
function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function sentences(parts) { return parts.filter(Boolean).join(" "); }
function dotted(parts) { return parts.filter(Boolean).join(" · "); }
function countyList(served) { return String(served || "").split(",").map(function (c) { return c.trim(); }).filter(Boolean); }
function names(rows, pick) {   // each name once, in alphabetical order
  return rows.map(pick).filter(function (x, i, all) { return x && all.indexOf(x) === i; }).sort();
}
function quantile(values, q) {   // the usual definition, with linear interpolation (type 7)
  var s = values.slice().sort(function (a, b) { return a - b; }), at = (s.length - 1) * q, i = Math.floor(at);
  return i + 1 < s.length ? s[i] + (at - i) * (s[i + 1] - s[i]) : s[i];
}
function eachVirus(make) {
  var all = {};
  VIRUSES.forEach(function (v) { all[v.key] = make(v); });
  return all;
}

// ---------- readers ----------
//
// A reader gets the answers and the settings. With nothing to show it returns { missing: { title, lead, list, help } }.
// Otherwise it returns { place, name, site, people, week, posted, credit, note, others, basis, series }. Each series is
//   { weeks: { "2026-12-12": { value, text, words, category, count, none } }, cuts, names, before, after, cap }
// with weeks named by the Saturday they end on. text is the value. words take its place when there is no amount to print.
// none: draw a hollow bar. cuts are the limits between the bands called names. cap: bars may run off the chart.

// CDC: WVAL rows for the county (atcp-73re), the highest WVAL in each category over all years, which are CDC's own cut-offs,
// the counties with recent data, and counts of samples per site, day and result for each virus (j9g8-acpt, ymmh-divb, 45cq-cw4i).
// Without the cut-offs the charts have no lines, and without the samples the counts are left out.
function readCdc(got, f) {
  var county = String(f.county || "Washtenaw").trim();
  var state = titleCase(String(f.state || "Michigan").replace(/_/g, " ").trim());
  var wantSite = siteNum(f.site_id), nickname = String(f.site_name || "").trim();
  var place = countyKey(county) === countyKey(state) ? state :
    county + (/\b(county|parish|borough|city)$/i.test(county) ? "" : " County") + ", " + state;
  var sites = sitesIn(got[0], county);
  if (!sites.length) {
    var counties = (got[2] || []).reduce(function (all, r) { return all.concat(countyList(r.counties_served)); }, []);
    return { missing: {
      title: "No recent CDC wastewater data for " + place, lead: "Set the county to one that reports in " + state + ":",
      list: names(counties, String), help: "Check the county and state in the settings, or try a neighboring county."
    } };
  }
  var site = sites.filter(function (s) { return s.id === wantSite; })[0], note = "";
  if (!site) {
    site = defaultSite(sites);
    if (wantSite) note = "Site " + wantSite + " has no recent data here. Showing site " + site.id + ".";
  }
  var label = site.id === wantSite && nickname ? nickname : "Site " + site.id;
  var others = sites.filter(function (s) { return s !== site; });
  var samples = [].concat(got[3] || [], got[4] || [], got[5] || []);
  return {
    place: place, name: county + " · " + label, site: label, people: people(site.pop),
    week: isoDay(dayNum(site.latest)), posted: site.updated, note: note,
    credit: "CDC NWSS" + (/WastewaterSCAN/i.test(site.source) ? " with WastewaterSCAN" : ""),
    others: others.slice(0, SITES_LISTED).map(function (s) { return s.id + " (" + people(s.pop, true) + ")"; }).join(", ") +
      (others.length > SITES_LISTED ? " +" + (others.length - SITES_LISTED) + " more" : ""),
    series: eachVirus(function (v) {
      var counts = sampleCounts(samples, site.id, v.key), weeks = {};
      site.rows.forEach(function (r) {
        if (r.pathogen_target !== v.cdc) return;
        var week = isoDay(dayNum(r.week_end)), c = counts[week] || { found: 0, all: 0 };
        weeks[week] = {
          value: parseFloat(r.site_wval), text: wvalText(r.site_wval), category: String(r.site_wval_category || "").trim(),
          count: countText(c.found, c.all), none: c.all > 0 && !c.found
        };
      });
      return rated(weeks, got[1], v.cdc, LEVELS, "WVAL");
    })
  };
}

function sitesIn(rows, county) {
  var want = countyKey(county);
  function pick(match) {
    return rows.filter(function (r) { return r.site && countyList(r.counties_served).some(function (c) { return match(countyKey(c)); }); });
  }
  var mine = pick(function (k) { return k === want; });
  // Virginia's independent cities are listed as "Norfolk City".
  if (!mine.length) mine = pick(function (k) { return k.replace(/city$/, "") === want.replace(/city$/, ""); });
  var by = {};
  mine.forEach(function (r) {
    var id = siteNum(r.site), s = by[id] || (by[id] = { id: id, latest: "", rows: [] });
    s.rows.push(r);
    if (r.week_end > s.latest) {
      s.latest = r.week_end; s.pop = parseFloat(r.population_served) || 0; s.source = String(r.source || ""); s.updated = r.date_updated;
    }
  });
  return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.pop - a.pop || a.id - b.id; });
}

// The largest site that is up to date, so the screen does not hop between plants when one reports a week late.
function defaultSite(sites) {
  var newest = Math.max.apply(null, sites.map(function (s) { return dayNum(s.latest); }));
  return sites.filter(function (s) { return newest - dayNum(s.latest) <= STEADY_DAYS; })[0];
}

function sampleCounts(samples, siteId, target) {
  var by = {};
  samples.forEach(function (r) {
    if (siteNum(r.site) !== siteId || r.pcr_target !== target) return;
    var w = weekEnd(r.sample_collect_date), c = by[w] || (by[w] = { found: 0, all: 0 }), n = parseInt(r.n, 10) || 0;
    c.all += n;
    if (r.pcr_target_detect === "yes") c.found += n;
  });
  return by;
}

// Published values with the publisher's own cut-offs: the highest value it has put in each of the first four categories.
// Those are used only if all four are there, in order.
function rated(weeks, highest, virus, names, unit) {
  var cuts = names.slice(0, 4).map(function (level) {
    var hit = (highest || []).filter(function (r) { return r.virus === virus && titleCase(String(r.level || "")) === level; })[0];
    return hit ? parseFloat(hit.hi) : NaN;
  });
  var usable = cuts.every(function (c, i) { return c > (i ? cuts[i - 1] : 0); });
  return { weeks: weeks, cuts: usable ? cuts : [], names: names, before: unit + " ", after: "", cap: true };
}

// University of Michigan lab: its samples in CDC's files, one file per virus, newest first. Amounts are only compared with amounts
// from the same laboratory method, so older samples are left out once the lab changes its method for a virus.
function readMichigan(got, f) {
  var id = UM_PLANTS[siteNum(f.um_plant)] ? siteNum(f.um_plant) : "954", town = UM_PLANTS[id];
  var files = got.slice(0, 3).filter(Boolean), newest = [].concat.apply([], files)[0] || {};
  var out = fromSamples([].concat.apply([], files.map(function (rows) {
    return rows.filter(function (r) { return r.major_lab_method === rows[0].major_lab_method; });
  })).map(function (r) {
    return { target: r.pcr_target, day: r.sample_collect_date, value: parseFloat(r.pcr_target_flowpop_lin), found: r.pcr_target_detect === "yes" };
  }), " copies");
  if (!out) {
    return { missing: { title: "No recent samples from " + town, list: [], help: "Choose another plant in the settings, or CDC as the data source." } };
  }
  out.name = town;
  out.place = town + ", Michigan";
  out.site = "CDC site " + id;
  out.people = people(newest.population_served);
  out.posted = newest.date_updated;
  out.credit = "University of Michigan lab, via CDC NWSS";
  VIRUSES.forEach(function (v, i) { if (!got[i]) out.series[v.key].absent = "The " + v.name + " file did not load this time."; });
  return out;
}

// Pennsylvania Department of Health (3c5w-gmss): WVAL rows for one place, the state's cut-offs, and the places with recent data.
function readPennsylvania(got, f) {
  var place = String(f.pa_place || "Harrisburg").trim(), rows = got[0];
  if (!rows.length) {
    return { missing: {
      title: "No recent Pennsylvania data for " + place, lead: "Places that reported in the past month:",
      list: names(got[2] || [], function (r) { return r.municipality; }), help: "Choose another place in the settings."
    } };
  }
  return {
    name: place, place: place + ", Pennsylvania", site: rows[0].county_municipality || "", credit: "Pennsylvania Department of Health",
    week: isoDay(Math.max.apply(null, rows.map(function (r) { return dayNum(r.week_ending_on); }))),
    series: eachVirus(function (v) {
      var weeks = {};
      rows.forEach(function (r) {
        if (r.pathogen_target !== v.name) return;
        var n = parseFloat(r.wval_number);   // the state writes 0 when most measurements were too low
        weeks[isoDay(dayNum(r.week_ending_on))] = { value: n, text: wvalText(r.wval_number), category: titleCase(String(r.wval_category || "").trim()), none: n === 0 };
      });
      return rated(weeks, got[1], v.name, LEVELS, "WVAL");
    })
  };
}

// Chicago Department of Public Health (4tzt-ir6h): weekly levels for one site or for all of them together, the city's cut-offs,
// and the sites with recent data. The city enters an average of 0 for a week in which no virus was detected.
function readChicago(got, f) {
  var site = String(f.chi_site || "All sites").trim(), all = site === "All sites", rows = got[0];
  var name = all ? "Chicago" : site.replace(/ PS$/, " pumping station");
  if (!rows.length) {
    return { missing: {
      title: "No recent data from Chicago for " + (all ? "all sites together" : name), lead: "Sites that reported in the past month:",
      list: names(got[2] || [], function (r) { return r.sitename; }), help: "Choose another site in the settings."
    } };
  }
  return {
    name: name, place: all ? "Chicago, Illinois" : name + ", Chicago", site: all ? "average of all sites" : "",
    week: rows.map(function (r) { return r.week_end.slice(0, 10); }).sort().pop(), credit: "Chicago Department of Public Health",
    series: eachVirus(function (v) {
      var weeks = {};
      rows.forEach(function (r) {
        if (r.pathogen !== v.name) return;
        weeks[r.week_end.slice(0, 10)] = {
          value: parseFloat(r.wkavg_val), text: wvalText(r.wkavg_val), category: String(r.wkavg_val_category || "").trim(),
          none: parseFloat(r.target_wkavg_concentration) === 0
        };
      });
      return rated(weeks, got[1], v.name, CITY_LEVELS, "VAL");
    })
  };
}

// Washington State Department of Health: one file with every plant. It writes 0 when nothing was measured and has no "detected" column.
function readWashington(got, f) {
  var plant = String(f.wa_plant || "West Point Wastewater Treatment Plant Influent").trim();
  var rows = got[0].filter(function (r) { return r["Site Name"] === plant; });
  var out = fromSamples(rows.map(function (r) {
    var n = parseFloat(r["Normalized Pathogen Concentration (gene copies/person/day)"]);
    return { target: r["PCR Pathogen Target"], day: r["Sample Collection Date"], value: n, found: n > 0 };
  }), " copies");
  if (!out) {
    return { missing: {
      title: "Washington's file no longer has " + plant, lead: "Plants in the file:",
      list: names(got[0], function (r) { return shortPlant(r["Site Name"]); }), help: "Choose another plant in the settings."
    } };
  }
  // Some of its small amounts are below the lab's detection limit, so "positive" would claim more than the file says.
  VIRUSES.forEach(function (v) {
    var weeks = out.series[v.key].weeks;
    Object.keys(weeks).forEach(function (w) { weeks[w].count = weeks[w].all + (weeks[w].all === 1 ? " sample" : " samples"); });
  });
  out.name = shortPlant(plant);
  out.place = out.name + ", Washington";
  out.site = rows[0].County + " County";
  out.posted = rows[0]["Date/Time Updated"];
  out.credit = "Washington State Department of Health";
  return out;
}
function shortPlant(s) {   // "City of Everett WWTP" is Everett
  return String(s || "").replace(/^City of /, "").replace(/ (Wastewater|Water Reclamation|Clean Water|Sewage|Treatment|Reclamation|WWTP)\b.*$/, "");
}

// Colorado Department of Public Health and Environment: the samples of one utility, and the utilities with recent samples.
function readColorado(got, f) {
  var utility = String(f.co_utility || "Boulder").trim();
  var rows = got[0].filter(function (r) { return r.measure_date; });
  var out = fromSamples(rows.map(function (r) {
    var n = parseFloat(r.viral_conc_raw_LP3);
    return { target: r.pcr_target, day: new Date(r.measure_date).toISOString(), value: n, found: n > COLORADO_NONE };
  }), " copies/L");
  if (!out) {
    return { missing: {
      title: "No recent Colorado data for " + (COLORADO_NAMES[utility] || utility), lead: "Utilities that reported in the past month:",
      list: names(got[1] || [], function (r) { return COLORADO_NAMES[r.utility] || r.utility; }), help: "Choose another utility in the settings."
    } };
  }
  var posted = /^(\d+)\/(\d+)\/(\d{4})/.exec(rows[0].publish_date || "");
  out.name = COLORADO_NAMES[utility] || utility;
  out.place = out.name + ", Colorado";
  out.posted = posted ? posted[3] + "-" + ("0" + posted[1]).slice(-2) + "-" + ("0" + posted[2]).slice(-2) : "";
  out.credit = "Colorado Department of Public Health and Environment";
  return out;
}

// Public Health Agency of Canada: the current level of every place, and weekly averages from a second, larger file.
async function readCanada(got, f) {
  var place = String(f.ca_place || "Canada").trim(), measures = VIRUSES.map(function (v) { return v.ca; });
  var all = got[0].filter(function (r) { return r.weekStart && measures.indexOf(r.measureid) >= 0; });
  var rows = all.filter(function (r) { return r.Location === place; });
  if (!rows.length) {
    var newest = all.map(function (r) { return r.weekStart; }).sort().pop();
    return { missing: {
      title: "Canada's file no longer has " + place, lead: "Places with recent data:", help: "Choose another place in the settings.",
      list: names(all.filter(function (r) { return r.weekStart >= daysAfter(newest, -28); }), function (r) { return r.Location; })
    } };
  }
  var at = rows[0], kind = KINDS_OF_PLACE.findIndex(function (k) { return k.key === at.grouping; });
  var history = await canadaWeeks(place, kind);
  return {
    name: place.replace(/(City|Town) of /g, ""),
    place: place.replace(/(City|Town) of /g, "") + (place === "Canada" || place === at.province ? "" : ", " + at.province),
    site: kind < 0 ? "" : KINDS_OF_PLACE[kind].text,
    week: rows.map(function (r) { return weekEnd(r.weekStart); }).sort().pop(),
    credit: "Public Health Agency of Canada", note: history ? "" : "The weekly amounts did not load this time.",
    series: eachVirus(function (v) {
      var r = rows.filter(function (x) { return x.measureid === v.ca; })[0], weeks = {};
      if (!r) return { weeks: weeks, cuts: [], names: [] };
      var date = weekEnd(r.weekStart), level = r.Viral_Activity_Level;
      ((history && history[v.ca]) || []).forEach(function (h) {
        var w = weekEnd(h.start);
        if (w > daysAfter(date, -7 * YEAR_WEEKS)) weeks[w] = { value: h.value, text: amountText(h.value) };
      });
      markStandIns(weeks);
      var now = weeks[date] || (weeks[date] = { value: NaN });
      // The file has two columns for the level. Where only one of them says that nothing was detected, neither is shown.
      if (level === "Non-detect" && r.latestLevel === level) markNone(now);
      now.category = now.none ? "Not detected" : /^(Low|Moderate|High)$/.test(level) ? level : "Not rated";
      var cuts = [parseFloat(r.t_low), parseFloat(r.t_high)];
      return { weeks: weeks, cuts: cuts[0] < cuts[1] ? cuts : [], names: ["Low", "Moderate", "High"], before: "", after: " copies/mL" };
    })
  };
}
// Canada enters a sample without the virus as a fixed low amount and does not mark it. An amount that was measured has too many
// digits to come back exactly, so a place's lowest amount is taken for that stand-in when more than one week has it.
function markStandIns(weeks) {
  var dates = Object.keys(weeks), lowest = Math.min.apply(null, dates.map(function (w) { return weeks[w].value; }));
  var same = dates.filter(function (w) { return weeks[w].value === lowest; });
  if (same.length > 1) same.forEach(function (w) { markNone(weeks[w]); });
}
// { covN2: [{ start, value }], ... } for at least the past year of a place, or null when it does not come in time. The whole file
// is too large for the 5 seconds that a transform gets, so only the end of the place's rows is fetched. The file is sorted by kind
// of place, then by name, then by week, so a search by halves finds where they end. Where a city has a single site, the file has
// rows for each of them under the same name, and only the site's rows fill the column called site.
async function canadaWeeks(place, kind) {
  var signal = AbortSignal.timeout(4000), size = 0, column = {};
  // The whole rows between two positions in the file, each as a list of cells.
  async function rowsAt(from, to) {
    var answer = await fetch(CANADA_WEEKLY, { signal: signal, headers: { Range: "bytes=" + Math.max(from, 0) + "-" + to } });
    if (answer.status !== 206) { await answer.body.cancel(); throw new Error("No part of the file came"); }
    size = +answer.headers.get("content-range").split("/")[1];
    var lines = (await answer.text()).split("\n");
    await new Promise(function (go) { setTimeout(go, 0); });   // without this pause the next request opens a second connection
    return lines.slice(from > 0 ? 1 : 0, to < size - 1 ? -1 : lines.length).map(function (l) { return l.trim().split(","); });
  }
  function kindOf(row) { return KINDS_OF_PLACE.findIndex(function (k) { return !k.column || row[column[k.column]]; }); }
  try {
    (await rowsAt(0, CANADA_ROW * 2))[0].forEach(function (name, i) { column[name] = i; });
    var low = 0, high = size;
    while (high - low > CANADA_YEAR) {
      var middle = Math.floor((low + high) / 2), row = (await rowsAt(middle, middle + CANADA_ROW * 2))[0] || [""];
      var before = row.length > 1 && (kindOf(row) - kind || (row[column.Location] <= place ? -1 : 1)) < 0;
      if (before) low = middle; else high = middle;
    }
    var out = {};
    (await rowsAt(low - CANADA_YEAR, high + CANADA_ROW * 2)).forEach(function (r) {
      var value = parseFloat(r[column.w_avg]), measure = r[column.measureid];
      if (r[column.Location] !== place || kindOf(r) !== kind || !isFinite(value)) return;
      (out[measure] = out[measure] || []).push({ start: r[column.weekstart], value: value });
    });
    return Object.keys(out).length ? out : null;
  } catch (e) {
    return null;
  }
}

// ---------- amounts ----------

function markNone(week, words) { week.none = true; week.words = words || "not detected"; }

// Weekly figures from single samples, { target, day, value, found }, or null when there are none. The amount of a week is its
// middle sample. When most samples had no virus, the middle one has no amount either, and the week is marked that way.
function fromSamples(samples, after) {
  var weeks = eachVirus(function (v) {
    var by = {};
    samples.forEach(function (s) {
      if (String(s.target).toLowerCase() !== v.key || !isFinite(s.value)) return;
      var w = weekEnd(s.day), k = by[w] || (by[w] = { values: [], found: 0, all: 0 });
      k.values.push(s.value);
      k.all++;
      if (s.found) k.found++;
    });
    Object.keys(by).forEach(function (w) {
      var k = by[w];
      k.value = quantile(k.values, 0.5);
      k.text = amountText(k.value);
      k.count = countText(k.found, k.all);
      if (k.found * 2 < k.all) markNone(k, k.found ? "few positives" : "");
    });
    return by;
  });
  var fullest = VIRUSES.map(function (v) { return weeks[v.key]; }).sort(function (a, b) { return Object.keys(b).length - Object.keys(a).length; })[0];
  if (!Object.keys(fullest).length) return null;
  var week = fullWeek(fullest), year = daysAfter(week, -7 * (YEAR_WEEKS - 1));
  // Every virus is compared over the same weeks, so that one sentence on screen is true for all of them.
  var start = VIRUSES.map(function (v) { return Object.keys(weeks[v.key]).filter(function (w) { return w >= year && w <= week; }).sort(); })
    .filter(function (dates) { return dates.length >= ENOUGH_WEEKS; })
    .reduce(function (latest, dates) { return dates[0] > latest ? dates[0] : latest; }, year);
  return {
    week: week,
    basis: dayNum(start) - dayNum(year) < 21 ? "over the past year" : "since " + MONTHS[+start.slice(5, 7) - 1] + " " + start.slice(0, 4),
    series: eachVirus(function (v) { return quarters(weeks[v.key], start, week, after); })
  };
}

// The newest week that is about as full as usual. A week that has only just begun would be judged on a single sample.
function fullWeek(weeks) {
  var dates = Object.keys(weeks).sort().reverse();
  var usual = quantile(dates.slice(1, 9).map(function (d) { return weeks[d].all; }), 0.5);
  return dates.slice(0, 2).filter(function (d) { return weeks[d].all >= Math.min(2, usual); })[0] || dates[0];
}

function quarters(weeks, start, end, after) {
  // A week with no amount counts as lower than any week that has one.
  var past = Object.keys(weeks).filter(function (w) { return w >= start && w <= end; }).map(function (w) { return weeks[w].words ? 0 : weeks[w].value; });
  var enough = past.length >= ENOUGH_WEEKS, low = quantile(past, 0.25), high = quantile(past, 0.75);
  Object.keys(weeks).forEach(function (w) {
    var k = weeks[w];
    k.category = k.words ? capital(k.words) : !enough ? "Too new" : k.value > high ? QUARTERS[2] : k.value < low ? QUARTERS[0] : QUARTERS[1];
  });
  // A cut-off of 0 would lie on the axis, so it is not drawn, and the band below it does not exist.
  var from = !enough || !high ? 2 : low ? 0 : 1;
  return { weeks: weeks, cuts: [low, high].slice(from), names: QUARTERS.slice(from), before: "", after: after };
}

// ---------- charts ----------

function pct(v) { return Math.round(v * 10000) / 100; }
var FLOOR = 0.98;   // the axis sits just inside the bottom edge of the picture, so it is never clipped

// Band names beside the chart, each at the middle of its band. A name too close to the one below it is left out.
function bands(cuts, labels, top) {
  var shown = 0;
  return labels.map(function (name, i) {
    return { name: name, at: ((i ? cuts[i - 1] : 0) + (i < cuts.length ? cuts[i] : top)) / 2 / top };
  }).filter(function (b) {
    var fits = !shown || b.at - shown >= 0.14;
    if (fits) shown = b.at;
    return fits;
  }).map(function (b) { return { name: b.name, y: pct((1 - b.at) * FLOOR) }; });
}

function chart(weeks, s) {   // weeks: the last eight, null where there is no value
  // A hollow week without an amount gets a small stub, so that it can be seen and a stand-in value never looks like a measurement.
  function size(w) { return w && !w.words ? w.value : 0; }
  var max = Math.max.apply(null, weeks.map(size)), last = s.cuts[s.cuts.length - 1];
  // Each virus has its own cut-offs, so each chart has its own scale. For WVAL the room above the last cut-off is limited:
  // CDC's feed has values in the thousands and even millions, which would flatten every other week.
  var top = last ? Math.max(max * 1.06, last * 1.35) : max * 1.06 || 1;
  if (last && s.cap) top = Math.min(top, last * 2.2);
  return {
    bars: weeks.map(function (w, i) {
      if (!w) return null;
      var h = Math.max(Math.min(size(w) / top, 1), w.none && !size(w) ? 0.07 : 0.015) * FLOOR;
      return { x: pct((i + 0.14) / weeks.length), w: pct(0.72 / weeks.length), y: pct(FLOOR - h), h: pct(h), hollow: !!w.none, cut: size(w) > top };
    }).filter(Boolean),
    axis: pct(FLOOR),
    lines: s.cuts.map(function (c) { return pct((1 - c / top) * FLOOR); }),
    bands: last ? bands(s.cuts, s.names, top) : []
  };
}

// ---------- the screen ----------

function virus(v, s, week, src) {
  var dates = Object.keys(s.weeks).filter(function (d) { return d <= week; }).sort().reverse();
  var last = s.weeks[dates[0]], prev = s.weeks[dates[1]], current = dates[0] === week;
  function full(w) { return w.words || (w.text ? s.before + w.text + s.after : ""); }
  var amount = last && !last.words ? full(last) : "";
  var earlier = prev && full(prev) ? pretty(dates[1]) + ": " + (amount ? prev.words || prev.text : full(prev)) : "";
  var shown = [];
  for (var k = WEEKS - 1; k >= 0; k--) {
    var w = s.weeks[daysAfter(week, -7 * k)];
    shown.push(w && isFinite(w.value) ? w : null);
  }
  return {
    name: v.name, disease: v.disease, has_data: !!last, current: current, category: last ? last.category : "",
    headline: current ? last.category : last ? "No new data" : "No data",
    amount: amount, detail: amount && earlier ? amount + " (" + earlier + ")" : amount || earlier,
    count: current && last.count ? last.count : "",
    last: last ? "Last: " + last.category + (amount ? ", " + amount : "") + " (" + pretty(dates[0]) + ")" : "",
    absent: s.absent || (src.ours ? "No " + v.name + " samples in the past year." : src.short + " has no " + v.name + " level for this place."),
    chart: shown.some(Boolean) ? chart(shown, s) : null
  };
}

// The small print, in four lengths: full screen, half vertical, half horizontal, quadrant.
function smallPrint(out, r, src, daysOld) {
  function any(test) { return out.pathogens.some(test); }
  function bar(test) { return any(function (p) { return p.chart && p.chart.bars.some(test); }); }
  var lines = any(function (p) { return p.chart && p.chart.lines.length; });
  var compared = src.ours && lines && "Compared with this site's own weeks " + r.basis;
  var dottedLines = !src.ours && lines && "Dotted lines: " + src.lines + ".";
  var bars = src.bars && any(function (p) { return p.chart; }) && "Bars: " + src.bars + ".";
  var hollow = bar(function (b) { return b.hollow; }) && "Hollow bar: " + src.hollow;
  var cut = bar(function (b) { return b.cut; }) && "Broken bar: off the scale.";
  var fresh = any(function (p) { return p.current && p.category === "Too new"; }) && "Too new: fewer than " + ENOUGH_WEEKS + " weeks to compare with.";
  out.key = sentences([
    compared && compared + ", our calculation.", bars, dottedLines,
    hollow && hollow + " that week.", cut, fresh, src.about || "Not a case count."
  ]);
  out.key_tall = sentences([compared && compared + ".", dottedLines, hollow && hollow + " that week.", cut, fresh, "Not case counts."]);
  out.key_wide = sentences([out.note || (compared ? compared + "." : "Bars: last " + WEEKS + " weeks."), hollow && hollow + ".", cut, fresh, "Not case counts."]);
  out.key_small = sentences([daysOld > STALE_DAYS && "Data " + daysOld + " days old.", compared && compared + ".", "Not case counts.", !src.ours && hollow && hollow + "."]);
}

async function transform(input) {
  input = input || {};
  var f = customFields(input), src = SOURCES[String(f.source || "").trim()] || SOURCES.cdc, got = answers(input);
  var out = { ok: false, bar: src.bar, bar_short: src.short, credit: src.bar, note: "" };
  var usable = got.slice(0, src.files).some(function (rows) {
    return rows && (src.columns || []).every(function (name) { return rows[0] && name in rows[0]; });
  });
  if (!usable) {   // which is not the same as no data for this place
    out.message = { title: capital(src.service) + " gave no usable answer", help: "Your settings are fine. The next refresh will try again." };
    return out;
  }
  var r = await src.read(got, f);
  if (r.missing) {
    out.message = { title: r.missing.title, lead: r.missing.lead, list: r.missing.list.join(", "), help: r.missing.help };
    return out;
  }
  var offset = parseInt((input.trmnl && input.trmnl.user && input.trmnl.user.utc_offset) || 0, 10) || 0;   // seconds
  var daysOld = Math.floor((Date.now() + offset * 1000) / DAY) - dayNum(r.week);
  out.ok = true;
  out.place = r.place;
  var ending = "week ending " + pretty(r.week);
  out.where = capital(dotted([r.site, r.people && r.people + " people", ending + ", " + r.week.slice(0, 4)]));
  out.where_tall = capital(dotted([r.site, ending]));
  out.where_wide = dotted([r.place, r.site, ending]);
  out.where_small = dotted([r.name, ending]);
  out.note = sentences([r.note, daysOld > STALE_DAYS && "The newest data is " + daysOld + " days old."]);
  out.credit = dotted([r.credit, r.posted && "posted " + pretty(r.posted)]);
  out.others = r.others || "";
  out.first_week = pretty(daysAfter(r.week, -7 * (WEEKS - 1)));
  out.last_week = pretty(r.week);
  out.pathogens = VIRUSES.map(function (v) { return virus(v, r.series[v.key], r.week, src); });
  out.long = out.pathogens.some(function (p) { return p.headline.length > 9; });   // then all three are set in a smaller size
  smallPrint(out, r, src, daysOld);
  return out;
}

async function run(input) { return transform(input); }
