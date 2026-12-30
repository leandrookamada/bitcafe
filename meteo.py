"""Clima real, opcional. So e usado se a pessoa informar uma cidade nos ajustes.

Envia ao Open-Meteo apenas o nome da cidade (uma vez) e coordenadas arredondadas.
"""
import json
import urllib.parse
import urllib.request


def _pedir(url, params):
    with urllib.request.urlopen(url + "?" + urllib.parse.urlencode(params), timeout=8) as r:
        return json.loads(r.read(200000))


def achar(cidade):
    r = _pedir("https://geocoding-api.open-meteo.com/v1/search", {"name": cidade, "count": 1, "language": "pt"}).get("results")
    if not r:
        raise LookupError("cidade não encontrada")
    c = r[0]
    return {"cidade": ", ".join(x for x in (c["name"], c.get("admin1"), c.get("country_code")) if x),
            "lat": round(c["latitude"], 1), "lon": round(c["longitude"], 1)}


def clima(codigo):
    for limite, nome in ((1, "limpo"), (3, "nublado"), (48, "neblina"), (67, "chuva"), (77, "neve"), (82, "chuva"), (86, "neve"), (99, "tempestade")):
        if codigo <= limite:
            return nome
    return "nublado"


def agora(lat, lon):
    d = _pedir("https://api.open-meteo.com/v1/forecast", {"latitude": lat, "longitude": lon, "current": "weather_code"})
    return clima(int(d["current"]["weather_code"]))
