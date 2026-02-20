import os
import json
from datetime import datetime, timedelta

CACHE_DIR = "Z:/cache"

def ensure_cache_dir():
    if not os.path.exists(CACHE_DIR):
        os.makedirs(CACHE_DIR)

def cache_path(symbol):
    return os.path.join(CACHE_DIR, f"{symbol}.json")

def load_cache(symbol, max_age_minutes=5):
    ensure_cache_dir()
    path = cache_path(symbol)

    if not os.path.exists(path):
        return None

    modified = datetime.fromtimestamp(os.path.getmtime(path))
    if datetime.now() - modified > timedelta(minutes=max_age_minutes):
        return None

    try:
        with open(path, "r") as f:
            return json.load(f)
    except:
        return None

def save_cache(symbol, data):
    ensure_cache_dir()
    path = cache_path(symbol)
    with open(path, "w") as f:
        json.dump(data, f)
