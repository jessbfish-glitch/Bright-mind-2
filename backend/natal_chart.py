"""Natal chart computation using Swiss Ephemeris (pyswisseph).

Given birth date + time + city (or lat/lon), returns:
  - all 10 classical planets + Chiron + N/S Nodes + Lilith
  - Ascendant (rising) + Midheaven (MC) + IC + DC
  - 12 houses (Placidus)
  - major aspects (conjunction, sextile, square, trine, opposition) + quincunx
  - retrograde flags
All times handled in UTC internally; user supplies local time + place.
"""
from __future__ import annotations
import swisseph as swe
from datetime import datetime
from typing import Dict, List, Optional, Tuple
from timezonefinder import TimezoneFinder
from geopy.geocoders import Nominatim, ArcGIS, Photon
import pytz
import math
import logging

logger = logging.getLogger(__name__)

_tf = TimezoneFinder()
# Cascading geocoders — try Nominatim first (most accurate for cities),
# then ArcGIS (no API key, lenient), then Photon (Komoot's OSM-based service).
_geocoders = [
    ('nominatim', Nominatim(user_agent='brightmind-astro-1.0')),
    ('arcgis',    ArcGIS(timeout=10)),
    ('photon',    Photon(user_agent='brightmind-astro-1.0', timeout=10)),
]


SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo',
        'Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']

PLANETS = [
    ('Sun',       swe.SUN),
    ('Moon',      swe.MOON),
    ('Mercury',   swe.MERCURY),
    ('Venus',     swe.VENUS),
    ('Mars',      swe.MARS),
    ('Jupiter',   swe.JUPITER),
    ('Saturn',    swe.SATURN),
    ('Uranus',    swe.URANUS),
    ('Neptune',   swe.NEPTUNE),
    ('Pluto',     swe.PLUTO),
    ('Chiron',    swe.CHIRON),
    ('North Node', swe.TRUE_NODE),
    ('Lilith',    swe.MEAN_APOG),
]

ASPECTS = [
    ('conjunction', 0, 8),
    ('sextile',     60, 5),
    ('square',      90, 7),
    ('trine',       120, 7),
    ('opposition',  180, 8),
    ('quincunx',    150, 3),
]


def _sign_and_degree(longitude: float) -> Tuple[str, float]:
    longitude = longitude % 360
    idx = int(longitude // 30)
    deg = longitude - idx * 30
    return SIGNS[idx], deg


def geocode(city: str) -> Optional[Dict]:
    """Try multiple geocoding services in order. Returns first success."""
    last_err = None
    for name, g in _geocoders:
        try:
            loc = g.geocode(city, timeout=10)
            if loc:
                return {'lat': loc.latitude, 'lon': loc.longitude, 'display': loc.address, 'provider': name}
        except Exception as e:
            last_err = e
            logger.warning(f'Geocoder {name} failed for {city!r}: {e}')
            continue
    if last_err:
        logger.error(f'All geocoders failed for {city!r}; last error: {last_err}')
    return None


def compute_chart(birth_date: str, birth_time: str, lat: float, lon: float) -> Dict:
    """birth_date 'YYYY-MM-DD', birth_time 'HH:MM' (local). lat/lon decimal.

    Returns a serializable dict for the frontend.
    """
    # Determine timezone from lat/lon
    tz_name = _tf.timezone_at(lng=lon, lat=lat) or 'UTC'
    tz = pytz.timezone(tz_name)
    local_dt = tz.localize(datetime.strptime(f'{birth_date} {birth_time}', '%Y-%m-%d %H:%M'))
    utc_dt = local_dt.astimezone(pytz.UTC)
    jd = swe.julday(utc_dt.year, utc_dt.month, utc_dt.day,
                     utc_dt.hour + utc_dt.minute/60 + utc_dt.second/3600)

    flag = swe.FLG_SWIEPH | swe.FLG_SPEED
    planets = []
    for name, body in PLANETS:
        try:
            xx, _ = swe.calc_ut(jd, body, flag)
            lon_p = xx[0]
            speed = xx[3] if len(xx) > 3 else 0.0
            sign, deg = _sign_and_degree(lon_p)
            planets.append({
                'name': name,
                'longitude': lon_p,
                'sign': sign,
                'degree': round(deg, 2),
                'retrograde': name != 'North Node' and speed < 0,
            })
        except Exception as e:
            planets.append({'name': name, 'error': str(e)})

    # South Node opposite True Node
    nn = next((p for p in planets if p.get('name') == 'North Node'), None)
    if nn and 'longitude' in nn:
        sn_lon = (nn['longitude'] + 180) % 360
        sn_sign, sn_deg = _sign_and_degree(sn_lon)
        planets.append({
            'name': 'South Node', 'longitude': sn_lon, 'sign': sn_sign,
            'degree': round(sn_deg, 2), 'retrograde': False,
        })

    # Houses (Placidus)
    cusps, ascmc = swe.houses(jd, lat, lon, b'P')
    asc_sign, asc_deg = _sign_and_degree(ascmc[0])
    mc_sign, mc_deg = _sign_and_degree(ascmc[1])
    dsc_lon = (ascmc[0] + 180) % 360
    ic_lon = (ascmc[1] + 180) % 360
    dsc_sign, dsc_deg = _sign_and_degree(dsc_lon)
    ic_sign,  ic_deg  = _sign_and_degree(ic_lon)

    houses = []
    for i, cusp in enumerate(cusps[:12], 1):
        s, d = _sign_and_degree(cusp)
        houses.append({'house': i, 'cusp_longitude': cusp, 'sign': s, 'degree': round(d, 2)})

    # Assign planets to houses
    def _house_for(lon_p):
        for i in range(12):
            a = cusps[i]
            b = cusps[(i+1) % 12]
            if b < a:  # wraps 360
                if lon_p >= a or lon_p < b:
                    return i + 1
            else:
                if a <= lon_p < b:
                    return i + 1
        return None
    for p in planets:
        if 'longitude' in p:
            p['house'] = _house_for(p['longitude'])

    # Aspects
    aspects = []
    plist = [p for p in planets if 'longitude' in p]
    for i, a in enumerate(plist):
        for b in plist[i+1:]:
            diff = abs(a['longitude'] - b['longitude'])
            if diff > 180:
                diff = 360 - diff
            for name, target, orb in ASPECTS:
                if abs(diff - target) <= orb:
                    aspects.append({
                        'a': a['name'], 'b': b['name'],
                        'type': name, 'orb': round(abs(diff - target), 2),
                    })
                    break

    return {
        'birth': {
            'date': birth_date, 'time': birth_time,
            'lat': lat, 'lon': lon, 'tz': tz_name,
            'utc': utc_dt.isoformat(),
        },
        'sun_sign':    next((pl['sign'] for pl in planets if pl.get('name') == 'Sun'), None),
        'moon_sign':   next((pl['sign'] for pl in planets if pl.get('name') == 'Moon'), None),
        'rising_sign': asc_sign,
        'angles': {
            'ascendant':  {'sign': asc_sign, 'degree': round(asc_deg, 2)},
            'midheaven':  {'sign': mc_sign,  'degree': round(mc_deg, 2)},
            'descendant': {'sign': dsc_sign, 'degree': round(dsc_deg, 2)},
            'imum_coeli': {'sign': ic_sign,  'degree': round(ic_deg, 2)},
        },
        'planets': planets,
        'houses': houses,
        'aspects': aspects,
    }
