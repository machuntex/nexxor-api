import finnhub
from .cache import load_cache, save_cache

API_KEY = "d692vppr01qs7u9kik70d692vppr01qs7u9kik7g"

client = finnhub.Client(api_key=API_KEY)

def get_finnhub_stock(symbol):
    cached = load_cache(symbol)
    if cached:
        return cached

    try:
        quote = client.quote(symbol)
        price = quote.get("c")

        if not price:
            return None

        data = {"symbol": symbol, "price": price, "source": "finnhub"}

        save_cache(symbol, data)
        return data
    except:
        return None
