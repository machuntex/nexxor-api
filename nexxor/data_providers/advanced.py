import requests

ALPHAVANTAGE_API_KEY = "EKI49F95L4CAPK72"

def get_advanced_stock(symbol):
    try:
        url = (
            f"https://www.alphavantage.co/query"
            f"?function=GLOBAL_QUOTE&symbol={symbol}&apikey={ALPHAVANTAGE_API_KEY}"
        )
        r = requests.get(url)
        data = r.json()

        if "Global Quote" in data and "05. price" in data["Global Quote"]:
            price = float(data["Global Quote"]["05. price"])
            return {"price": price}
    except:
        pass

    return None
