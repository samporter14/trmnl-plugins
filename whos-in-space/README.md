# Who's in Space

Everyone in orbit right now, grouped by spacecraft and station (ISS, Tiangong, free flight), with each mission's flight day. Data comes from the [People in Space API](https://github.com/corquaid/international-space-station-APIs) by corquaid, a community-maintained list.

![TRMNL X, all layouts](previews/trmnl-x-all-layouts-local.png)

More previews: [TRMNL OG](previews/og-all-layouts-local.png) and [TRMNL X portrait](previews/trmnl-x-portrait-all-layouts-local.png).

## How it works
- TRMNL polls `https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json`. No server, cron job or key.
- `transform.js` groups people by spacecraft and assigns a station: `iss: true` is the ISS, Shenzhou/Tianzhou or CMSA crews are Tiangong, anything else is a free flight. Spacecraft are sorted by station, then launch date; commanders are listed first.
- "Day N" is the mission's flight day, counted from the `launched` time (launch day is day 1). "First flight" is shown when the source's `days_in_space` (days flown before the current mission) is 0. On the TRMNL X, the full layout also shows career days.
- Refresh is 6 hours. The list changes only a few times a year.

## Limits
- The source is updated by hand after launches and landings, so it can lag real events by a few days and can miss crew members. The plugin shows the file as-is.
- open-notify's astros endpoint is not used; it no longer tracks current crews.

## Layouts
- **full**: the total, a per-station summary and ISS expedition, then the full list by spacecraft.
- **half_horizontal**: the total plus one row per spacecraft (4 on the OG and X portrait, 5 on X landscape), then "+N more spacecraft".
- **half_vertical**: the total plus spacecraft blocks (4 on the OG, 6 on the X), then "+N more spacecraft".
- **quadrant**: the total and the per-station summary.

Previews are approximate local renders with TRMNL framework 3.4.6; real devices dither differently.

Unofficial; not affiliated with NASA, CMSA, Roscosmos, any other space agency, or corquaid.
