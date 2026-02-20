import yfinance as yf

def _gbp_from_gbp_pence(symbol: str, ticker: yf.Ticker, value: float) -> float:
    """
    Yahoo/yfinance liefert bei vielen .L Tickers 'GBp'/'GBX' (= Pence).
    Dann in GBP umrechnen.
    """
    if value is None:
        return None

    if not symbol.endswith(".L"):
        return value

    # Versuche zuerst echte Currency-Info
    cur = None
    try:
        info = getattr(ticker, "fast_info", None)
        if info and isinstance(info, dict):
            cur = info.get("currency")
    except Exception:
        cur = None

    if cur is None:
        try:
            info = ticker.info or {}
            cur = info.get("currency")
        except Exception:
            cur = None

    # Wenn klar GBp/GBX -> Pence -> /100
    if cur in ("GBp", "GBX"):
        return value / 100.0

    # Fallback-Heuristik (falls info blockiert ist):
    # Die meisten LSE-Aktien notieren in Pence; Werte >= 20 sind nahezu sicher Pence.
    if value >= 20:
        return value / 100.0

    return value


def get_yahoo_stock(symbol):
    try:
        ticker = yf.Ticker(symbol)

        # 5 Tage -> zuverlässiger prev_close
        data = ticker.history(period="5d", interval="1d")
        if data is None or data.empty:
            return None

        closes = data["Close"].dropna()
        if len(closes) == 0:
            return None

        price = float(closes.iloc[-1])
        price = _gbp_from_gbp_pence(symbol, ticker, price)

        prev_close = None
        change = None
        change_pct = None

        if len(closes) >= 2:
            prev_close = float(closes.iloc[-2])
            prev_close = _gbp_from_gbp_pence(symbol, ticker, prev_close)

            change = price - prev_close
            if prev_close != 0:
                change_pct = (change / prev_close) * 100.0

        return {
            "price": price,
            "prev_close": prev_close,
            "change": change,
            "change_pct": change_pct
        }

    except Exception:
        return None

