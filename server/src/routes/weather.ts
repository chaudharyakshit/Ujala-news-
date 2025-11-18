import express from 'express';

const router = express.Router();

// GET /api/weather?city=Delhi NCR
// Or /api/weather?lat=28.6139&lon=77.2090
router.get('/', async (req, res) => {
  const city = (req.query.city as string) || 'Delhi NCR';
  const lat = req.query.lat ? Number(req.query.lat) : undefined;
  const lon = req.query.lon ? Number(req.query.lon) : undefined;

  try {
    let latitude = lat;
    let longitude = lon;

    if (latitude == null || longitude == null) {
      // Geocode via Open-Meteo
      const geoUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
      geoUrl.searchParams.set('name', city);
      geoUrl.searchParams.set('count', '1');
      geoUrl.searchParams.set('language', 'en');
      geoUrl.searchParams.set('format', 'json');
      const g = await fetch(geoUrl.toString());
      const gj = await g.json();
      if (!gj?.results?.length) {
        return res.status(404).json({ error: 'location_not_found' });
      }
      latitude = gj.results[0].latitude;
      longitude = gj.results[0].longitude;
    }

    // Weather from Open-Meteo
    const wUrl = new URL('https://api.open-meteo.com/v1/forecast');
    wUrl.searchParams.set('latitude', String(latitude));
    wUrl.searchParams.set('longitude', String(longitude));
    wUrl.searchParams.set('current_weather', 'true');
    wUrl.searchParams.set('hourly', 'temperature_2m,relative_humidity_2m,precipitation_probability');
    wUrl.searchParams.set('daily', 'weathercode,temperature_2m_max,temperature_2m_min');
    wUrl.searchParams.set('timezone', 'auto');

    const r = await fetch(wUrl.toString());
    const data = await r.json();

    return res.json({
      city,
      coordinates: { latitude, longitude },
      current: data.current_weather,
      daily: data.daily,
      hourly: data.hourly ? { time: data.hourly.time, temperature_2m: data.hourly.temperature_2m } : undefined,
      source: 'open-meteo',
    });
  } catch (e: any) {
    console.error('weather error', e?.message || e);
    return res.status(500).json({ error: 'weather_fetch_failed' });
  }
});

export default router;
