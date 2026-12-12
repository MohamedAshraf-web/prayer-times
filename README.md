# Prayer Times — مواقيت الصلاة

**Live demo:** https://mohamedashraf-web.github.io/prayer-times/

Prayer times and the Hijri date for the ten largest Egyptian cities, read live from the [Aladhan API](https://aladhan.com/prayer-times-api). Shows the next prayer with a live countdown, highlights it in the list, and dims the ones already passed.

![Screenshot](./screenshot.png)

## What this project demonstrates

**Working with a real API.** `fetch` against `api.aladhan.com` with the city's coordinates, `method=5` (Egyptian General Authority of Survey) and an explicit `timezonestring`, so the times come back in Cairo time rather than the browser's.

**Async states done properly.** Loading, loaded, and failed are all real screens. A failed request shows the HTTP status and a retry button instead of a blank page, and a stale response for a previous city can't overwrite the current one.

**Time logic without a date library.** Times are parsed to seconds, the current moment is read in `Africa/Cairo` through `Intl.DateTimeFormat.formatToParts`, and the next prayer is found by comparison. The countdown ticks once a second and rolls over to the next prayer on its own.

**Arabic formatting.** Times render in 12-hour Arabic (`٥:٠٥ ص`), numbers through `Intl.NumberFormat('ar-EG')`, and the Hijri date comes from the API's own `date.hijri` fields.

## Features

- Ten cities, from Port Said to Aswan
- Next-prayer countdown, updating every second
- Full day list: Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha
- Hijri date and weekday in Arabic
- Error and retry states, and the data source is named in the footer

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build
```

Node 18 or newer. No API key. The page calls `https://api.aladhan.com` directly from the browser, so it needs a network connection.

## Structure

```
src/main.tsx     mount the app
src/App.tsx      city list, fetch, countdown, list rendering
src/style.css    all styles
```
