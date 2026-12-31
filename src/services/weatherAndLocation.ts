import { CITY_PRESETS } from '../data/islamicContent';
import type { LocationConfig, TemperatureUnit } from '../types';

export interface LiveWeatherData {
  temperatureC: number;
  weatherCode: number;
  conditionEn: string;
  conditionUr: string;
  humidity?: number;
  windKmh?: number;
  timeZone?: string;
  fetchedAt: string;
}

export interface WeatherState {
  loading: boolean;
  data: LiveWeatherData | null;
  unavailableReason: string | null;
}

export function decodeWmoWeatherCode(code: number): { en: string; ur: string; icon: 'sun' | 'cloud' | 'rain' | 'storm' | 'fog' | 'snow' } {
  if (code === 0) return { en: 'Clear Sky', ur: 'صاف موسم', icon: 'sun' };
  if (code >= 1 && code <= 3) return { en: 'Partly Cloudy', ur: 'جزوی ابر آلود', icon: 'cloud' };
  if (code === 45 || code === 48) return { en: 'Fog / Mist', ur: 'دھند', icon: 'fog' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { en: 'Rain / Showers', ur: 'بارش', icon: 'rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { en: 'Snowfall', ur: 'برف باری', icon: 'snow' };
  if (code >= 95) return { en: 'Thunderstorm', ur: 'گرج چمک اور بارش', icon: 'storm' };
  return { en: 'Variable Sky', ur: 'معتدل موسم', icon: 'cloud' };
}

export function formatTemperature(tempC: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    const f = (tempC * 9) / 5 + 32;
    return `${Math.round(f)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export async function fetchOpenMeteoWeather(latitude: number, longitude: number): Promise<LiveWeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&timezone=auto`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) {
    throw new Error(`Weather API HTTP ${resp.status}`);
  }
  const json = await resp.json();
  const cur = json?.current;
  if (!cur || typeof cur.temperature_2m !== 'number') {
    throw new Error('Weather data missing from provider response');
  }
  const wmo = decodeWmoWeatherCode(Number(cur.weather_code ?? 0));
  return {
    temperatureC: cur.temperature_2m,
    weatherCode: Number(cur.weather_code ?? 0),
    conditionEn: wmo.en,
    conditionUr: wmo.ur,
    humidity: typeof cur.relative_humidity_2m === 'number' ? Math.round(cur.relative_humidity_2m) : undefined,
    windKmh: typeof cur.wind_speed_10m === 'number' ? Math.round(cur.wind_speed_10m) : undefined,
    timeZone: typeof json.timezone === 'string' ? json.timezone : undefined,
    fetchedAt: new Date().toISOString(),
  };
}

export function formatLocalDateTime(date: Date, timeZone?: string): {
  timeStr: string;
  dateStr: string;
  dayStr: string;
  tzLabel: string;
} {
  const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  try {
    const timeStr = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: tz,
    }).format(date);

    const dateStr = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: tz,
    }).format(date);

    const dayStr = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      timeZone: tz,
    }).format(date);

    return { timeStr, dateStr, dayStr, tzLabel: tz };
  } catch {
    return {
      timeStr: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      dateStr: date.toLocaleDateString(),
      dayStr: date.toLocaleDateString([], { weekday: 'long' }),
      tzLabel: tz,
    };
  }
}

function findNearestPresetCity(lat: number, lon: number) {
  let best = CITY_PRESETS[0];
  let bestDist = Infinity;
  for (const c of CITY_PRESETS) {
    const d = (c.latitude - lat) ** 2 + (c.longitude - lon) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return { preset: best, approxDeg: Math.sqrt(bestDist) };
}

export async function reverseGeocodeLocation(latitude: number, longitude: number): Promise<LocationConfig> {
  let city = '';
  let country = '';
  let timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  // 1. Try Open-Meteo for exact IANA timezone at these coordinates
  try {
    const weather = await fetchOpenMeteoWeather(latitude, longitude);
    if (weather.timeZone) timeZone = weather.timeZone;
  } catch {
    // Keep device IANA timezone fallback
  }

  // 2. Try OpenStreetMap Nominatim for accurate city & country name
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude.toFixed(4)}&lon=${longitude.toFixed(4)}&zoom=10&accept-language=en`;
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (r.ok) {
      const data = await r.json();
      const addr = data?.address || {};
      city = addr.city || addr.town || addr.village || addr.state_district || addr.county || addr.state || '';
      country = addr.country || '';
    }
  } catch {
    // Fallback below
  }

  if (!city) {
    const nearest = findNearestPresetCity(latitude, longitude);
    if (nearest.approxDeg < 0.7) {
      city = nearest.preset.city;
      country = nearest.preset.country;
      timeZone = nearest.preset.timeZone;
    } else {
      city = `GPS ${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`;
      country = 'Detected Location';
    }
  }

  return {
    city,
    country: country || 'Current Location',
    latitude,
    longitude,
    timeZone,
    mode: 'auto',
  };
}
