"""Fetch the site's weather once and save it as wx.json (run by .github/workflows/weather.yml every 3 hours).

Visitors read this file instead of calling Open-Meteo themselves, so the site never hits Open-Meteo's
per-device daily limit (Dec 7, 2026: it did, and the day strip lost its weather icons).
Writes the two raw Open-Meteo answers exactly as the page would have received them:
  day  - one point in DC, 16 days (day strip, picks, hero badges)  -> index.html loadWx
  rain - the map's 20-point grid, 7 days hourly (map rain, sunset) -> map.js loadRain
The grid must match GLAT/GLNG in map.js.
usage: python -I tools/weather_fetch.py [out.json]
"""
import json, sys, time, urllib.request

DAY = ("https://api.open-meteo.com/v1/forecast?latitude=38.9&longitude=-77.04&daily=weather_code,temperature_2m_max,"
       "temperature_2m_min,precipitation_probability_max&hourly=weather_code,precipitation_probability"
       "&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=16")
GLAT = [38.65, 38.92, 39.18, 39.45]
GLNG = [-77.6, -77.31, -77.03, -76.74, -76.45]
la = [a for a in GLAT for b in GLNG]
lo = [b for a in GLAT for b in GLNG]
RAIN = ("https://api.open-meteo.com/v1/forecast?latitude=" + ",".join(map(str, la)) + "&longitude=" + ",".join(map(str, lo))
        + "&hourly=precipitation_probability,precipitation&daily=sunrise,sunset&timezone=America%2FNew_York&forecast_days=7")


def get(url):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "dmv-tonight-weather"}), timeout=60) as r:
                return json.load(r)
        except Exception as e:
            err = e
            time.sleep(10 * (i + 1))
    raise SystemExit("weather fetch failed: %s" % err)


day, rain = get(DAY), get(RAIN)
if not day.get("daily", {}).get("time") or not isinstance(rain, list) or len(rain) != 20:
    raise SystemExit("unexpected answer from Open-Meteo")
out = sys.argv[1] if len(sys.argv) > 1 else "wx.json"
json.dump({"v": 1, "t": int(time.time() * 1000), "day": day, "rain": rain}, open(out, "w"), separators=(",", ":"))
print("wrote", out)
