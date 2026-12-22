# Wastewater Watch

Weekly SARS-CoV-2, influenza A and RSV results from the wastewater near you, with the last eight weeks for each virus. You choose the source: CDC for most places in the United States, or a university lab, state, city or national program that publishes its own data.

![Washtenaw County, Michigan, with CDC's data, on a TRMNL X](previews/trmnl-x-full.png)

More previews: [all seven sources](previews/seven-sources-local.png), [TRMNL OG](previews/og-full-local.png), [TRMNL X portrait](previews/trmnl-x-portrait-full-local.png), and the smaller layouts [half horizontal](previews/og-half_horizontal-local.png), [half vertical](previews/og-half_vertical-local.png) and [quadrant](previews/og-quadrant-local.png).

## Sources

| Source | Places | What the data hold | Terms |
|---|---|---|---|
| [CDC](https://data.cdc.gov/d/atcp-73re), National Wastewater Surveillance System (default) | 826 counties in 49 states, DC and the U.S. Virgin Islands (December 2026) | CDC's level and its number (WVAL, the Wastewater Viral Activity Level), and the samples for [SARS-CoV-2](https://data.cdc.gov/d/j9g8-acpt), [influenza A](https://data.cdc.gov/d/ymmh-divb) and [RSV](https://data.cdc.gov/d/45cq-cw4i) | Public domain, except WastewaterSCAN's samples (CC BY-NC 4.0) |
| [University of Michigan lab](https://um.wastewatermonitoring.dataepi.org/) (Wigginton-Eisenberg Lab) | Ann Arbor, Flint, Jackson, Mt. Clemens, Tecumseh, Wixom, Ypsilanti | The amount in every sample, taken from CDC's sample files | Public domain (CDC) |
| [Pennsylvania](https://data.pa.gov/d/3c5w-gmss) Department of Health | 35 places | The state's level and WVAL | Public domain |
| [Chicago](https://data.cityofchicago.org/d/4tzt-ir6h) Department of Public Health | 7 sites and their average | The city's level and its number (VAL) | The city's own, see [Notices](#notices) |
| [Washington](https://doh.wa.gov/data-and-statistical-reports/diseases-and-chronic-conditions/communicable-disease-surveillance-data/respiratory-illness-data-dashboard) State Department of Health | 28 plants | The amount in every sample | None stated |
| [Colorado](https://data-cdphe.opendata.arcgis.com/datasets/CDPHE::cdphe-colorado-wastewater-surveillance-data/about) Department of Public Health and Environment | 22 utilities | The amount in every sample | "No restrictions for using or disseminating" |
| [Canada](https://health-infobase.canada.ca/wastewater/), Public Health Agency | 65 (sites, cities, provinces and the whole country) | The agency's level and the weekly average | Free to copy for non-commercial use, see [Notices](#notices) |

CDC posts on Fridays and Pennsylvania on Mondays. On December 22, 2026, the newest week was the one ending December 12 for most places, and December 19 for eight places in Pennsylvania. Data older than 14 days is labelled with its age.

The sources overlap. The Michigan lab's samples, and most of those from Washington and Colorado, are also behind CDC's levels. What these options add is the measured amounts, sometimes a newer week (Pennsylvania), and places that are not in CDC's data (Canada).

## What the words on the screen mean

**A level, such as High.** With CDC, Pennsylvania, Chicago and Canada, the level and the number are the publisher's own. The dotted lines are its cut-offs.

**Top 25%, Middle 50%, Bottom 25%.** The data files for the Michigan lab, Washington and Colorado hold amounts but no level, so this rating is our own calculation:

- The value of a week is its middle sample (the median).
- It is compared with the same plant's weeks over the past year, at least 26 of them. The limits are the 25th and 75th percentiles, which [Canada's agency uses too](https://health-infobase.canada.ca/wastewater/technical-notes.html).
- A week in which fewer than half of the samples were positive has no amount, and counts as lower than any week that has one.
- For the Michigan lab, only samples measured with the same laboratory method are compared.

It says how a week ranks within the plant's own year, and nothing about other plants or earlier winters. In winter most ratings are Top 25%, because the year includes the summer. The rating can also differ from a level on the publisher's own dashboard. The Michigan lab, for example, rates its samples by thirds or against case and hospitalization rates, after a correction that CDC's files do not include.

**Few positives, Not detected.** Fewer than half, or none, of the week's samples contained the virus. These weeks get a hollow bar. For the other sources, the small print on the screen says what a hollow bar means. For CDC it is a week that has a level but not one positive sample.

**Not rated.** Canada's file has two columns for the level. If only one of them says that nothing was detected, the screen shows neither.

**Too new.** Fewer than 26 weeks to compare with.

## Read it with care

- **These are not case counts.** They say how much viral RNA was in the sewage.
- **Numbers cannot be compared between viruses, and levels not between sources.** At CDC, 10 is Moderate for influenza A but Very High for RSV ([CDC's cut-offs](https://www.cdc.gov/wastewater/about/wval.html)). Pennsylvania and Chicago use different cut-offs from CDC.
- **A high level can rest on no positive sample.** CDC's files store a sample without the virus as half of its detection limit, and a week in which every sample was like that can still get a high level. That is why the screen counts positive samples. These are the levels of single sites in the ten weeks ending December 12, 2026:

  | Virus | Weeks rated High or Very High | Of these, without a positive sample |
  |---|---|---|
  | RSV | 703 | 140 (20%) |
  | Influenza A | 1,078 | 30 (3%) |
  | SARS-CoV-2 | 4,014 | 1 |

- **Influenza A in wastewater is not always human.** [CDC says](https://www.cdc.gov/bird-flu/spotlights/h5n1-response-09272024.html) that wastewater data cannot determine the source, which can also be an animal or an animal product, such as milk from an infected cow.
- **Two sites in one county can disagree.** They serve different sewers.
- **Recent weeks can change.** CDC first gave site 954 in Michigan a Low RSV level for the week ending November 14, 2026 (3.17). A month later it was Moderate (4.12).

Nothing on the screen is smoothed or interpolated. Missing weeks stay empty. If part of the data does not arrive, that part is left out, and if nothing arrives the screen says so.

## The University of Michigan option

CDC lists treatment plants by number only. We matched the lab's seven plants to CDC's numbers by looking up the sampling dates on the lab's own SARS-CoV-2 charts among the samples in CDC's file:

| Plant | CDC site | Dates found at this site | Best result at any other site |
|---|---|---|---|
| Ann Arbor | 954 | 112 of 114 | 92 |
| Flint | 794 | 100 of 100 | 72 |
| Jackson | 845 | 96 of 96 | 73 |
| Mt. Clemens | 896 | 105 of 105 | 74 |
| Tecumseh | 888 | 97 of 97 | 86 |
| Wixom | 2251 | 93 of 94 | 67 |
| Ypsilanti | 966 | 103 of 106 | 82 |

The amounts also rise and fall together (rank correlation 0.72 to 0.92). This is our inference. Neither CDC nor the lab has confirmed it.

At Ann Arbor and Jackson, WastewaterSCAN samples the same plant and CDC's level combines both. This option leaves WastewaterSCAN's samples out. The lab's own page shows its samples three to four days before CDC's files do.

## How it works

- TRMNL fetches the data itself, from six addresses at most. There is no key, account or server of ours in between. [`polling_url.liquid`](polling_url.liquid) builds the addresses for the chosen source.
- [`transform.js`](transform.js) has one reader for each source, which turns its data into the same shape. The rest of the code and all layouts are shared. The comments explain each source's way of recording a sample without the virus.
- The cut-offs of CDC, Pennsylvania and Chicago are the highest value in each category of their own data. For CDC that gives exactly the published cut-offs, so they stay right when CDC changes them, as it does every year.
- Canada's file with the weekly averages is 8.8 MB, too much for the five seconds that a TRMNL transform gets. The transform asks the server for the parts it needs (HTTP range requests, less than 0.2 MB in all).

The lists of places in `settings.yml` are fixed, and places start and stop. [`update_places.py`](update_places.py) rebuilds the lists for Pennsylvania, Chicago, Washington, Colorado and Canada from their data: `python3 update_places.py settings.yml`.

## Checked and left out

In December 2026 we also looked at these. Suggestions for others are welcome as an [issue](https://github.com/samporter14/trmnl-plugins/issues).

- **Refuse requests from TRMNL's servers:** California, Minnesota.
- **Out of date:** Delaware (June), Washington, DC (September), New York State (last sample in January). Tempe, Arizona, was three weeks behind.
- **SARS-CoV-2 only:** New York City, Virginia, Bloomington (Indiana).
- **Better covered by CDC:** Vermont (six plants, a week behind the eleven that CDC has) and Southern Nevada (a copy of CDC's levels).
- **No history:** Napa County, California.
- **No data file found, only a dashboard or PDF:** San Diego, Boston, Houston, Madison, Missouri, North Carolina, Utah, Wisconsin.
- **Not open to this use without permission:** WastewaterSCAN's own data. The Illinois Wastewater Surveillance System asks automated clients to stay away from its data service.

## Files

`settings.yml` (settings, form and polling addresses), `polling_url.liquid` (the same addresses, for reading), `transform.js`, `shared.liquid` (chart, icon and message templates), `full.liquid`, `half_horizontal.liquid`, `half_vertical.liquid`, `quadrant.liquid`, `update_places.py`, `icon.svg`, `previews/`. Files in `previews/` that end in `-local.png` are local renders.

## Notices

**Chicago.** The city requires this text: “This site provides applications using data that has been modified for use from its original source, www.cityofchicago.org, the official website of the City of Chicago.  The City of Chicago makes no claims as to the content, accuracy, timeliness, or completeness of any of the data provided at this site.  The data provided at this site is subject to change at any time.  It is understood that the data provided at this site is being used at one’s own risk.”

**Canada.** National Wastewater Monitoring of Pathogens, Public Health Agency of Canada. The screen shows a copy of the version available at https://health-infobase.canada.ca/wastewater/, for [non-commercial use](https://www.canada.ca/en/transparency/terms.html).

**WastewaterSCAN.** Some of the samples in CDC's files come from [WastewaterSCAN](https://data.wastewaterscan.org/about/), under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). The plugin only counts how many of them were positive. The project asks for this credit: “These data were collected as part of the WastewaterSCAN / SCAN project, a partnership between Stanford University, Emory University, and Verily funded philanthropically through a gift to Stanford University.” Its paper: A. B. Boehm et al., [Pathogen nucleic acids data in wastewater solids from 147 treatment plants in the United States: 2024–2025](https://doi.org/10.1016/j.dib.2026.112503), *Data in Brief* 65, 112503 (2026).

Unofficial. Not affiliated with or endorsed by any of the sources above.
