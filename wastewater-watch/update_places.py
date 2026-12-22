#!/usr/bin/env python3
"""Rebuild the pick lists for Pennsylvania, Chicago, Washington, Colorado and Canada in settings.yml.

Usage: python3 update_places.py settings.yml

A place is listed if it has a sample from the five weeks before the source's newest one. Run this now and then, since
places start and stop, then paste the custom_fields part of settings.yml into the plugin's form builder.
"""
import csv
import io
import json
import re
import sys
import urllib.parse
import urllib.request
from datetime import date, timedelta

DAYS = 35
PENNSYLVANIA = "https://data.pa.gov/resource/3c5w-gmss.json"
CHICAGO = "https://data.cityofchicago.org/resource/4tzt-ir6h.json"
WASHINGTON = "https://doh.wa.gov/sites/default/files/Data/Auto-Uploads/Respiratory-Illness/Downloadable_Wastewater.csv"
COLORADO = ("https://services3.arcgis.com/66aUo8zsujfVXRIT/arcgis/rest/services/"
            "CDPHE_Colorado_Wastewater_Surveillance_Data/FeatureServer/0/query")
CANADA = "https://health-infobase.canada.ca/src/data/wastewater/wastewater_trend.csv"
VIRUSES = {"covN2", "fluA", "rsv"}
# The state's own web page calls the three Metro plants Platte/Central, NTP and Clear Creek.
COLORADO_LABELS = {
    "CO Springs - Combined": "Colorado Springs",
    "Metro Wastewater RWHTF - CC": "Denver metro: Clear Creek",
    "Metro Wastewater RWHTF - NTP": "Denver metro: NTP (Northern Treatment Plant)",
    "Metro Wastewater RWHTF - PRC": "Denver metro: Platte/Central",
    "Upper Blue SD - Breckenridge": "Breckenridge (Upper Blue Sanitation District)",
}


def fetch(url, **query):
    if query:
        url += "?" + urllib.parse.urlencode(query)
    with urllib.request.urlopen(url, timeout=60) as answer:
        return answer.read().decode("utf-8-sig")


def since(newest):
    return (date.fromisoformat(newest[:10]) - timedelta(days=DAYS)).isoformat()


def pennsylvania():
    newest = json.loads(fetch(PENNSYLVANIA, **{"$select": "max(week_ending_on) as d"}))[0]["d"]
    rows = json.loads(fetch(PENNSYLVANIA, **{
        "$select": "municipality,county_municipality", "$group": "municipality,county_municipality",
        "$where": f"week_ending_on >= '{since(newest)}'"}))
    return sorted((f"{r['municipality']} ({r['county_municipality']})", r["municipality"]) for r in rows)


def chicago():
    newest = json.loads(fetch(CHICAGO, **{"$select": "max(week_end) as d"}))[0]["d"]
    rows = json.loads(fetch(CHICAGO, **{
        "$select": "sitename", "$group": "sitename", "$where": f"week_end >= '{since(newest)}'"}))
    sites = sorted(r["sitename"] for r in rows if r["sitename"] != "All sites")
    return [("Chicago (average of all sites)", "All sites")] + [(re.sub(r" PS$", " pumping station", s), s) for s in sites]


def short_plant(name):  # as in transform.js
    name = re.sub(r"^City of ", "", name)
    return re.sub(r" (Wastewater|Water Reclamation|Clean Water|Sewage|Treatment|Reclamation|WWTP)\b.*$", "", name)


def washington():
    rows = list(csv.DictReader(io.StringIO(fetch(WASHINGTON))))
    start = since(max(r["Sample Collection Date"] for r in rows))
    plants = {(r["County"], r["Site Name"]) for r in rows if r["Sample Collection Date"] >= start}
    return sorted((f"{county} County: {short_plant(name)}", name) for county, name in plants)


def colorado():
    def query(**extra):
        return json.loads(fetch(COLORADO, f="json", returnGeometry="false", **extra))["features"]
    newest = query(where="1=1", outFields="measure_date", orderByFields="measure_date DESC", resultRecordCount=1)
    start = date.fromtimestamp(newest[0]["attributes"]["measure_date"] / 1000) - timedelta(days=DAYS)
    rows = query(where=f"measure_date >= DATE '{start}'", outFields="utility", returnDistinctValues="true")
    names = {r["attributes"]["utility"] for r in rows}
    return sorted((COLORADO_LABELS.get(n, n), n) for n in names)


def canada():
    rows = [r for r in csv.DictReader(io.StringIO(fetch(CANADA))) if r["measureid"] in VIRUSES and r["weekStart"]]
    start = since(max(r["weekStart"] for r in rows))
    places = {}
    for r in rows:
        if r["weekStart"] >= start:
            places.setdefault((r["province"], r["grouping"], r["Location"]), set()).add(r["measureid"])
    order = ["Canada", "Province", "City", "Site"]
    kind = {"Canada": " (national average)", "Province": " (average of its sites)", "City": " (city average)", "Site": ""}
    options = []
    for province, group, name in sorted(places, key=lambda p: (p[0], order.index(p[1]), p[2])):
        label = name if group in ("Canada", "Province") else f"{province}: {name}"
        only = " (SARS-CoV-2 only)" if places[province, group, name] == {"covN2"} else ""
        options.append((label + kind[group] + only, name))
    return options


def main(path):
    with open(path, encoding="utf-8") as f:
        text = f.read()
    for field, places in {"pa_place": pennsylvania, "chi_site": chicago, "wa_plant": washington,
                          "co_utility": colorado, "ca_place": canada}.items():
        options = places()
        lines = "".join(f"  - {json.dumps(label, ensure_ascii=False)}: {json.dumps(value, ensure_ascii=False)}\n" for label, value in options)
        pattern = rf"(- keyname: {field}\n(?:  (?!options:).*\n)*  options:\n)(?:  - .*\n)*"
        text, found = re.subn(pattern, lambda m: m.group(1) + lines, text)
        if found != 1:
            sys.exit(f"{path} has no option list for {field}")
        print(field, len(options), "places")
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


if __name__ == "__main__":
    main(sys.argv[1])
