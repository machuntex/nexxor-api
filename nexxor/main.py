from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, JSONResponse
import yfinance as yf
import json
from pathlib import Path

app = FastAPI()

# Static-Files (CSS, JS)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Root liefert index.html
@app.get("/", response_class=HTMLResponse)
def read_root():
    with open("templates/index.html", "r", encoding="utf-8") as f:
        return f.read()

# Funktion zum Abrufen eines Stocks
def get_stock(symbol):
    ticker = yf.Ticker(symbol)

    # 2d kann an Wochenenden/Feiertagen zu kurz sein -> 7d + dropna ist stabiler
    data = ticker.history(period="7d")

    if data is None or data.empty or "Close" not in data:
        return {"curr": None, "prev": None, "pct": None}

    closes = data["Close"].dropna()
    if len(closes) < 2:
        return {"curr": None, "prev": None, "pct": None}

    curr = closes.iloc[-1]
    prev = closes.iloc[-2]

    diff = curr - prev
    pct = (diff / prev) * 100 if prev != 0 else 0.0

    return {
        "curr": round(float(curr), 2),
        "prev": round(float(prev), 2),
        "pct": round(float(pct), 2),
    }

# API liefert ALLE Aktien
@app.get("/stocks")
def stocks():
    symbols = {
        "AAPL": "AAPL",
        "PETR3": "PETR3.SA",
        "2628": "2628.HK",
        "ORC": "ORC",
        "8411": "8411.T",
        "BNOR": "BNOR.OL",
        "TGA": "TGA.L",
        "NDA": "NDA.DE",
        "DTE": "DTE.DE",
        "AES": "AES",
        "KTOS": "KTOS",
        "FXPO": "FXPO.L",
        "MP": "MP",
        "FLNC": "FLNC",
        "6525.T": "6525.T",
        "KGA.WH": "KGA.WH",
        "ALB": "ALB",
        "RVMD": "RVMD",
        "AEM": "AEM",
        "TXT": "TXT",
        "CM": "CM",
        "META": "META",
        "KER.PA": "KER.PA",
        "AMZN": "AMZN",
        "MSFT": "MSFT",
        "RHM.DE": "RHM.DE",
        "HON": "HON",
        "LDO:MI": "LDO:MI",
        "ENEL.MI": "ENEL:MI",
        "FCX": "FCX",
        "GKP.L": "GKP.L",
        "6146.T": "6146.T",
    }

    result = []

    for name, symbol in symbols.items():
        stock = get_stock(symbol)
        stock["symbol"] = name
        result.append(stock)

    return result

# Topics Endpoint (damit /topics nicht mehr 404 ist)
@app.get("/topics")
def topics():
    p = Path("data/topics.json")
    if not p.exists():
        return JSONResponse({"items": []})
    with p.open("r", encoding="utf-8") as f:
        return json.load(f)