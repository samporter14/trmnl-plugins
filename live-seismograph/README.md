# Live Seismograph

A live 24-hour seismograph drum (helicorder) from a seismic station you pick: one of about 220 USGS-run stations in the US and around the world. Each line is one hour of ground motion, newest hour at the bottom.

![Full layout, TRMNL OG](previews/AAM-og-full-local.png)

## Data
- **Drum plot:** the public USGS image `https://earthquake.usgs.gov/static/earthquake-network-operations/Seismic_Data/telemetry_data/{STATION}.png` (no key). It is the long-period vertical channel (LHZ), filtered to periods of 20-250 s, so it shows the slow surface waves from large earthquakes anywhere on Earth best. Small local events and traffic are mostly filtered out. USGS redraws it about every 30 minutes.
- **Station list:** the stations on USGS's heliplot pages (ANSS and GSN networks), as of December 2026. The `station` setting is a pick list, default US.AAM (Ann Arbor, Michigan).
- **Caption:** the largest M4.5+ earthquake worldwide in the past 24 hours, from the USGS GeoJSON feed `summary/4.5_day.geojson`. The caption does not claim that this quake made any particular wiggle on the plot.

## How it works
- The device renderer loads the USGS image inside an inline SVG. The `viewBox` crops it to the plot frame, and an SVG filter turns the coloured traces solid black for 1-bit and 2-bit screens.
- Row labels are relative (Now, -6 h, ...), counted from the plot's newest row.
- Layouts: full and half_vertical show 24 hours, half_horizontal the last 8, quadrant the last 6.
- `transform.js` keeps the largest quake, looks up the station's network and place name, and sends a HEAD request for the station's image. When USGS has no recent data it serves a small "Data Not Available" image (about 29 KB; live plots are 66 KB or more). Under 45 KB, the screen says the station has no recent data and suggests picking another. If the check fails, nothing is claimed and the plot is drawn as usual.

## Known limits
- Depends on the USGS image path and plot layout staying the same. If USGS changes the layout, the `viewBox` numbers in each layout need updating.
- Some stations are offline for maintenance at any time (28 of the list were on 2026-12-08).

## Previews
`previews/*-local.png` are local renders with TRMNL framework 3.4.6 CSS and fallback fonts (station codes in the file names: AAM Ann Arbor, KONO Kongsberg, COLA College AK, WES Weston MA offline, BW06 the longest place name). Real devices look a little different.

Unofficial; not affiliated with or endorsed by USGS or TRMNL.
