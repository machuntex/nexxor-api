// ===== Nexxor main.js (Tiles + Topics + Promo + Forecast Rotator + System Panel) =====
(function () {
  "use strict";

  // ---------- DOM ----------
  function $(id) { return document.getElementById(id); }
  function pad2(n) { return String(n).padStart(2, "0"); }

  // ---------- Escaping ----------
  function escapeHtml(str) {
    var s = String(str == null ? "" : str);
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
  function escapeAttr(str) { return escapeHtml(str); }

  // ---------- Company name map (Ticker -> Vollname) ----------
  var COMPANY_NAME = {
    "META": "Meta Platforms, Inc.",
    "TXT": "Textron Inc.",
    "DTE.DE": "Deutsche Telekom AG",
    "IFX.DE": "Infineon Technologies AG",
    "NDA.DE": "Aurubis AG",
    "HON": "Honeywell International Inc.",
    "AES": "The AES Corporation",
    "CM": "Canadian Imperial Bank of Commerce",
    "3988.HK": "Bank of China Limited",
    "ORC": "Orchid Island Capital, Inc.",
    "LYC.AX": "Lynas Rare Earths Limited",
    "RVMD": "Revolution Medicines, Inc.",

    "KTOS": "Kratos Defense & Security Solutions, Inc.",
    "AEM.TO": "Agnico Eagle Mines Limited",
    "8411.T": "Mizuho Financial Group, Inc.",
    "6525.T": "Kokusai Electric Corporation",
    "PAAS": "Pan American Silver Corp.",
    "KAP.L": "Kape Technologies plc",
    "KNT.TO": "K92 Mining Inc.",
    "6146.T": "Disco Corporation",
    "SCCO": "Southern Copper Corporation",
    "FCX": "Freeport-McMoRan Inc.",
    "TGA.JO": "Thungela Resources Limited",
    "2628.HK": "China Life Insurance Company Limited",
    "GKP.L": "Gatekeeper UK Ltd",
    "8306.T": "Mitsubishi UFJ Financial Group, Inc.",
    "AMZN": "Amazon.com, Inc.",

    "BNTX": "BioNTech SE",
    "MP": "MP Materials Corp.",
    "FLNC": "Fluence Energy, Inc.",
    "ALB": "Albemarle Corporation",
    "TCPC": "BlackRock TCP Capital Corp.",
    "LMND": "Lemonade, Inc.",
    "KER.PA": "Kering SA",
    "FXPO.L": "Ferrexpo plc",
    "KGH.WA": "KGHM Polska Miedź S.A.",

    "SMCI": "Super Micro Computer, Inc.",
    "RHM.DE": "Rheinmetall AG",
    "PETR3": "Petróleo Brasileiro S.A. - Petrobras",
    "BNOR.OL": "Bonheur ASA",
    "MSFT": "Microsoft Corporation"
  };

  var _missingCompanyNames = {};

  function normalizeSymbol(symbol) {
    if (symbol === null || symbol === undefined) return "";
    var s = String(symbol).trim().toUpperCase();
    s = s.replace(/^\(+|\)+$/g, "").trim();
    return s;
  }

  function companyNameFor(symbol) {
    var s = normalizeSymbol(symbol);
    if (!s) return "";
    if (COMPANY_NAME[s]) return COMPANY_NAME[s];

    if (!_missingCompanyNames[s]) {
      _missingCompanyNames[s] = true;
      console.warn('companyNameFor: Kein Eintrag für Ticker "' + s + '" in COMPANY_NAME gefunden.');
    }
    return "";
  }

  // ---------- URL safety ----------
  function safeUrl(url) {
    var u = String(url || "").trim();
    if (!u) return "#";
    var lower = u.toLowerCase();
    if (lower.indexOf("javascript:") === 0 || lower.indexOf("data:text/html") === 0) return "#";
    if (/^https?:\/\/.+/i.test(u)) return u;
    if (u.charAt(0) === "/") return u;
    if (/^[a-z0-9][a-z0-9._/-]*$/i.test(u)) return u;
    if (lower.indexOf("data:image/") === 0) return u;
    return "#";
  }

  // ---------- Numbers ----------
  function parseNumAny(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === "number" && Number.isFinite(v)) return v;

    var s0 = String(v).trim();
    if (!s0 || s0 === "--") return null;

    var hasComma = s0.indexOf(",") !== -1;
    var hasDot = s0.indexOf(".") !== -1;

    if (hasComma && !hasDot) {
      var norm1 = s0.replace(/\./g, "").replace(",", ".");
      var n1 = Number(norm1);
      return Number.isFinite(n1) ? n1 : null;
    }
    if (hasDot && !hasComma) {
      var n2 = Number(s0);
      return Number.isFinite(n2) ? n2 : null;
    }
    if (hasComma && hasDot) {
      var lastComma = s0.lastIndexOf(",");
      var lastDot = s0.lastIndexOf(".");
      var decComma = lastComma > lastDot;

      if (decComma) {
        var norm2 = s0.replace(/\./g, "").replace(",", ".");
        var n3 = Number(norm2);
        return Number.isFinite(n3) ? n3 : null;
      } else {
        var norm3 = s0.replace(/,/g, "");
        var n4 = Number(norm3);
        return Number.isFinite(n4) ? n4 : null;
      }
    }

    var n5 = Number(s0);
    return Number.isFinite(n5) ? n5 : null;
  }

  function formatDE(num, decimals) {
    if (decimals === undefined) decimals = 2;
    var n = parseNumAny(num);
    if (n === null) return "--";
    return n.toLocaleString("de-DE", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function formatPct(p) {
    var n = parseNumAny(p);
    if (n === null) return "--";
    var sign = n > 0 ? "+" : "";
    return sign + n.toFixed(2).replace(".", ",") + " %";
  }

  // ---------- Currency ----------
  function inferCurrencyCode(symbol) {
    var s = String(symbol || "").toUpperCase();
    if (s.endsWith(".DE")) return "EUR";
    if (s.endsWith(".MI") || s.endsWith(".PA")) return "EUR";
    if (s.endsWith(".HK")) return "HKD";
    if (s.endsWith(".T")) return "JPY";
    if (s.endsWith(".L")) return "GBP";
    if (s.endsWith(".OL")) return "NOK";
    if (s.endsWith(".SA")) return "BRL";
    return "USD";
  }

  function currencyDisplay(code) {
    var c = String(code || "").toUpperCase();
    if (c === "EUR") return { prefix: "€", suffix: "" };
    if (c === "USD") return { prefix: "$", suffix: "" };
    if (c === "GBP") return { prefix: "£", suffix: "" };
    if (c === "JPY") return { prefix: "¥", suffix: "" };
    if (c === "HKD") return { prefix: "HK$", suffix: "" };
    if (c === "NOK") return { prefix: "", suffix: "NOK" };
    if (c === "BRL") return { prefix: "R$", suffix: "" };
    return { prefix: "", suffix: c };
  }

  function formatMoney(num, code) {
    var n = parseNumAny(num);
    if (n === null) return "--";
    var disp = currencyDisplay(code);
    var v = formatDE(n, 2);
    if (disp.prefix) return disp.prefix + " " + v;
    if (disp.suffix) return v + " " + disp.suffix;
    return v;
  }

  // ---------- Tile background ----------
  function computeAlpha(absPct) {
    var a = 0.14 + Math.min(absPct, 6) * 0.083;
    return Math.max(0.14, Math.min(a, 0.64));
  }

  function tileBackground(pct) {
    var p = parseNumAny(pct);
    var n = (p === null ? 0 : p);
    var absPct = Math.abs(n);
    var a = computeAlpha(absPct);

    var green = "rgba(0, 210, 120, " + a + ")";
    var red = "rgba(255, 70, 70, " + a + ")";
    var base = (n >= 0) ? green : red;

    return "linear-gradient(180deg, " + base + " 0%, rgba(0,0,0,0.38) 100%)";
  }

  // ---------- Stock normalization ----------
  function pickFirst(obj, keys, fallback) {
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (obj && obj[k] !== undefined && obj[k] !== null) return obj[k];
    }
    return fallback;
  }

  function normalizeStocksPayload(payload) {
    if (!payload) return { asof: null, items: [] };

    if (Array.isArray(payload.items)) {
      return { asof: payload.asof || payload.ts || payload.time || null, items: payload.items };
    }
    if (Array.isArray(payload)) {
      return { asof: null, items: payload };
    }

    var candidate = payload.data || payload.stocks || payload.quotes || payload.result || payload.payload || null;
    var obj = (candidate && typeof candidate === "object") ? candidate : payload;

    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      var items = [];

      for (var symbol in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, symbol)) continue;
        var v = obj[symbol];
        if (!v || typeof v !== "object") continue;

        var prev = pickFirst(v, [
          "prev", "vortag", "previous", "previousClose", "prevClose",
          "closePrev", "c_prev", "yesterday", "lastClose", "pclose", "prev_close"
        ], null);

        var curr = pickFirst(v, [
          "curr", "aktuell", "current", "last", "price", "c",
          "close", "lastPrice", "ltp"
        ], null);

        var pct = pickFirst(v, [
          "pct", "changePct", "change_pct", "changePercent", "dp",
          "percent", "pctChange", "p_change", "change_percent"
        ], null);

        var ccy = pickFirst(v, [
          "ccy", "currency", "currCode", "unit", "fx"
        ], "");

        var prevN = parseNumAny(prev);
        var currN = parseNumAny(curr);

        if ((pct === null || pct === undefined) && prevN !== null && currN !== null && prevN !== 0) {
          pct = ((currN - prevN) / prevN) * 100;
        }

        var pctN = parseNumAny(pct);

        items.push({
          symbol: symbol,
          prev: prevN,
          curr: currN,
          pct: pctN,
          ccy: String(ccy || "").trim()
        });
      }

      return { asof: payload.asof || payload.ts || payload.time || null, items: items };
    }

    return { asof: payload.asof || null, items: [] };
  }

  // ---------- Market summary ----------
  function computeMarketSummary(items) {
    var arr = Array.isArray(items) ? items : [];
    var pctVals = [];
    for (var i = 0; i < arr.length; i++) {
      var v = parseNumAny(arr[i] && arr[i].pct);
      if (v !== null && Number.isFinite(v)) pctVals.push(v);
    }

    var count = pctVals.length;
    if (!count) return { count: 0, avgPct: 0, up: 0, down: 0 };

    var sum = 0;
    for (i = 0; i < pctVals.length; i++) sum += pctVals[i];
    var avgPct = sum / count;

    var up = 0;
    for (i = 0; i < pctVals.length; i++) if (pctVals[i] >= 0) up++;
    var down = count - up;

    return { count: count, avgPct: avgPct, up: up, down: down };
  }

  function computePrevFallback(currN, pct) {
    var c = parseNumAny(currN);
    var p = parseNumAny(pct);
    if (c === null || p === null) return null;
    var factor = 1 + (p / 100);
    if (!Number.isFinite(factor) || factor === 0) return null;
    return c / factor;
  }

  // ---------- Global data ----------
  var LAST_STOCK_ITEMS = [];

  // ---------- System Panel ----------
  function renderSystemPanel(items) {
    var perfEl = $("sys-perf");
    var upDownEl = $("sys-updown");
    var countEl = $("sys-count");
    var panel = $("systemPanel");

    // optional
    var perfEurEl = $("sys-perf-eur");
    var topEl = $("sys-top");
    var flopEl = $("sys-flop");

    if (!perfEl || !upDownEl || !countEl || !panel) return;

    var arr = Array.isArray(items) ? items : [];
    var summary = computeMarketSummary(arr);
    var avgPct = parseNumAny(summary.avgPct);
    if (avgPct === null) avgPct = 0;

    panel.classList.remove("green", "red");
    panel.classList.add(avgPct >= 0 ? "green" : "red");

    perfEl.textContent = formatPct(avgPct);

    upDownEl.innerHTML =
      '<span class="ud-up">' + escapeHtml(String(summary.up)) + '</span>' +
      '<span class="ud-sep">/</span>' +
      '<span class="ud-down">' + escapeHtml(String(summary.down)) + '</span>';

    countEl.textContent = String(summary.count);
    countEl.classList.remove("sys-pos", "sys-neg");
    countEl.classList.add(avgPct >= 0 ? "sys-pos" : "sys-neg");

    if (perfEurEl) {
      var FX_TO_EUR = { EUR: 1.0, USD: 0.92, GBP: 1.17, JPY: 0.0061, HKD: 0.118, NOK: 0.087, BRL: 0.19 };

      function toEUR(amount, code) {
        var a = parseNumAny(amount);
        if (a === null) return null;
        var c = String(code || "").toUpperCase();
        var rate = FX_TO_EUR[c];
        if (!rate) return null;
        return a * rate;
      }

      var eurDeltas = [];
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (!it) continue;

        var pct = parseNumAny(it.pct);
        if (pct === null) pct = 0;

        var code = (it.ccy && String(it.ccy).trim().length)
          ? String(it.ccy).trim().toUpperCase()
          : inferCurrencyCode(it.symbol);

        var currN = parseNumAny(it.curr);
        var prevN = parseNumAny(it.prev);
        var prevResolved = (prevN !== null) ? prevN : computePrevFallback(currN, pct);
        if (currN === null || prevResolved === null) continue;

        var eurDelta = toEUR(currN - prevResolved, code);
        if (eurDelta === null) continue;

        eurDeltas.push(eurDelta);
      }

      if (!eurDeltas.length) {
        perfEurEl.textContent = "--";
        perfEurEl.classList.remove("sys-pos", "sys-neg");
      } else {
        var sum = 0;
        for (i = 0; i < eurDeltas.length; i++) sum += eurDeltas[i];
        var avgEur = sum / eurDeltas.length;

        var sign = avgEur > 0 ? "+" : "";
        perfEurEl.textContent = sign + "€ " + formatDE(avgEur, 2);
        perfEurEl.classList.remove("sys-pos", "sys-neg");
        perfEurEl.classList.add(avgEur >= 0 ? "sys-pos" : "sys-neg");
      }
    }

    if (topEl || flopEl) {
      var sortedByPct = arr.slice().sort(function (a, b) {
        var ap = (a && a.pct !== null && a.pct !== undefined) ? Number(a.pct) : -Infinity;
        var bp = (b && b.pct !== null && b.pct !== undefined) ? Number(b.pct) : -Infinity;
        return bp - ap;
      });

      var top = sortedByPct.length ? sortedByPct[0] : null;
      var flop = sortedByPct.length ? sortedByPct[sortedByPct.length - 1] : null;

      if (topEl) {
        if (!top) topEl.textContent = "--";
        else {
          var tn = companyNameFor(top.symbol) || String(top.symbol || "--");
          topEl.textContent = tn + " (" + formatPct(top.pct) + ")";
        }
      }

      if (flopEl) {
        if (!flop) flopEl.textContent = "--";
        else {
          var fn = companyNameFor(flop.symbol) || String(flop.symbol || "--");
          flopEl.textContent = fn + " (" + formatPct(flop.pct) + ")";
        }
      }
    }
  }

  // ---------- Tiles ----------
  function findTilesHost() {
    var host = document.getElementById("tiles");
    if (host) return host;

    host = document.getElementById("kachel-container");
    if (host) return host;

    host = document.getElementById("kachelContainer");
    if (host) return host;

    host = document.querySelector(".kachel-container");
    if (host) return host;

    var candidates = document.querySelectorAll("div");
    for (var i = 0; i < candidates.length; i++) {
      var t = (candidates[i].textContent || "").trim();
      if (t === "Lade Kurse..." || t === "Lädt..." || t.indexOf("Lade Kurse") === 0) {
        return candidates[i];
      }
    }
    return null;
  }

  function renderTiles(items) {
    var host = findTilesHost();
    if (!host) {
      console.warn("renderTiles: Kein Tiles-Host gefunden (id='tiles' oder .kachel-container fehlt im HTML).");
      renderSystemPanel([]);
      return;
    }

    if (!host.classList.contains("kachel-container")) host.classList.add("kachel-container");

    host.innerHTML = "";

    var arr = Array.isArray(items) ? items : [];
    if (!arr.length) {
      host.innerHTML = '<div class="notice">Keine Stock-Daten zum Rendern.</div>';
      renderSystemPanel([]);
      return;
    }

    var sorted = arr.slice().sort(function (a, b) {
      var ap = (a && a.pct !== null && a.pct !== undefined) ? Number(a.pct) : 0;
      var bp = (b && b.pct !== null && b.pct !== undefined) ? Number(b.pct) : 0;
      return bp - ap;
    });

    renderSystemPanel(sorted);

    for (var i = 0; i < sorted.length; i++) {
      var it = sorted[i];

      var pct = parseNumAny(it && it.pct);
      if (pct === null) pct = 0;
      var up = pct >= 0;

      var code = (it && it.ccy && String(it.ccy).trim().length)
        ? String(it.ccy).trim()
        : inferCurrencyCode(it ? it.symbol : "");

      var currN = parseNumAny(it && it.curr);
      var prevN = parseNumAny(it && it.prev);
      var prevResolved = (prevN !== null) ? prevN : computePrevFallback(currN, pct);

      var tile = document.createElement("div");
      tile.className = "kurs-box";
      tile.style.backgroundImage = tileBackground(pct);

      var arrow = up ? "▲" : "▼";

      var fullName = companyNameFor(it ? it.symbol : "");
      var nameLine = fullName
        ? '<div class="tile-name" title="' + escapeAttr(fullName) + '">' + escapeHtml(fullName) + '</div>'
        : "";

      tile.innerHTML =
        nameLine +
        '<div class="ticker">' + escapeHtml(String((it && it.symbol) || "--")) + "</div>" +

        '<div class="kurs-row"><span class="label">Vortag</span><span class="value">' +
        escapeHtml(formatMoney(prevResolved, code)) + "</span></div>" +

        '<div class="kurs-row"><span class="label">Heute</span><span class="value ' +
        (up ? "pct-up" : "pct-down") + '">' +
        escapeHtml(formatPct(pct)) + ' <span class="arrow">' + arrow + "</span></span></div>" +

        '<div class="kurs-row"><span class="label">Aktuell</span><span class="value">' +
        escapeHtml(formatMoney(currN, code)) + "</span></div>";

      host.appendChild(tile);
    }
  }

  // ---------- Topics ----------
  function renderTopics(items) {
    var grid = $("topicsGrid");
    if (!grid) return;

    grid.innerHTML = "";
    var top3 = (Array.isArray(items) ? items : []).slice(0, 3);

    if (!top3.length) {
      grid.innerHTML = '<div class="notice">Keine Topics geladen. Prüfe data/topics.json.</div>';
      return;
    }

    for (var i = 0; i < top3.length; i++) {
      var t = top3[i];

      var status = String(t.status || "UNVERIFIED").toUpperCase();
      var isVerified = status === "VERIFIED";
      var conflict = !!t.conflict;

      var badgeClass = "topic-badge " + (isVerified ? "verified" : "unverified") + (conflict ? " conflict" : "");
      var badgeText = isVerified ? "VERIFIED" : "NOT VERIFIED";

      var imgUrl = t.image ? safeUrl(t.image) : "";
      var imgHtml = (imgUrl && imgUrl !== "#")
        ? '<img class="topic-image" src="' + escapeAttr(imgUrl) + '" alt="topic image" loading="lazy">'
        : "";

      var bullets = Array.isArray(t.bullets) ? t.bullets : [];
      var sources = Array.isArray(t.sources) ? t.sources : [];

      var bulletsHtml = bullets.length
        ? '<ul class="topic-bullets">' + bullets.map(function (b) {
            return "<li>" + escapeHtml(String(b)) + "</li>";
          }).join("") + "</ul>"
        : "";

      var sourcesHtml = sources.length
        ? '<div class="topic-sources">' + sources.map(function (s) {
            var name = (s && s.name) ? String(s.name) : "Quelle";
            var urlRaw = (s && s.url) ? String(s.url) : "#";
            var url = safeUrl(urlRaw);
            var tier = (s && s.tier) ? String(s.tier) : "";
            var asof = (s && s.asof) ? String(s.asof) : "";

            var metaParts = [];
            if (tier) metaParts.push(escapeHtml(tier));
            if (asof) metaParts.push(escapeHtml(asof));
            var meta = metaParts.join(" • ");

            if (!url || url === "#") {
              return '<span class="topic-source disabled">' + escapeHtml(name) + (meta ? " • " + meta : "") + "</span>";
            }
            return '<a class="topic-source" href="' + escapeAttr(url) + '" target="_blank" rel="noopener">' +
                   escapeHtml(name) + (meta ? " • " + meta : "") +
                   "</a>";
          }).join("") + "</div>"
        : '<div class="topic-sources"><span class="topic-source disabled">Keine Quellen angegeben</span></div>';

      var card = document.createElement("div");
      card.className = "topic-card";

      card.innerHTML =
        '<div class="' + badgeClass + '">' +
          '<span class="badge-icon"></span>' +
          badgeText + (conflict ? " • CONFLICT" : "") +
        "</div>" +
        imgHtml +
        '<div class="topic-title">' + escapeHtml(String(t.title || "—")) + "</div>" +
        '<div class="topic-summary">' + escapeHtml(String(t.summary || "")) + "</div>" +
        bulletsHtml +
        sourcesHtml;

      grid.appendChild(card);
    }
  }

  // ---------- Header clock / last update ----------
  function updateClockLine() {
    var now = new Date();
    var s =
      pad2(now.getDate()) + "." +
      pad2(now.getMonth() + 1) + "." +
      now.getFullYear() + " " +
      pad2(now.getHours()) + ":" +
      pad2(now.getMinutes()) + ":" +
      pad2(now.getSeconds());
    var el = $("clockLine");
    if (el) el.textContent = s;
  }

  function setLastUpdate(asof) {
    var lu = $("lastUpdate");
    if (!lu) return;
    if (!asof) { lu.textContent = "--"; return; }
    lu.textContent = String(asof).replace("T", " ").replace("Z", " UTC");
  }

  // ---------- Forecast ----------
  function setForecastHeader(title, text, footer) {
    var t = $("forecastTitle");
    var x = $("forecastText");
    var f = $("forecastFooter");
    if (t && title !== undefined) t.textContent = title;
    if (x && text !== undefined) x.textContent = text;
    if (f && footer !== undefined) f.textContent = footer;
  }

  function buildForecastTileHTML(symbol, companyName) {
    var symU = String(symbol).toUpperCase();
    var it = null;

    for (var i = 0; i < (LAST_STOCK_ITEMS || []).length; i++) {
      var x = LAST_STOCK_ITEMS[i];
      if (x && String(x.symbol).toUpperCase() === symU) { it = x; break; }
    }

    if (!it) {
      return '<div class="notice">Keine Kursdaten für ' + escapeHtml(String(symbol)) + " gefunden.</div>";
    }

    var pct = parseNumAny(it.pct);
    if (pct === null) pct = 0;
    var up = pct >= 0;

    var code = (it.ccy && String(it.ccy).trim().length)
      ? String(it.ccy).trim()
      : inferCurrencyCode(it.symbol);

    var currN = parseNumAny(it.curr);
    var prevN = parseNumAny(it.prev);
    var prevResolved = (prevN !== null) ? prevN : computePrevFallback(currN, pct);

    var lu = $("lastUpdate");
    var asof = lu ? (lu.textContent || "--") : "--";
    var verdict = up ? "Bullish Bias (placeholder)" : "Bearish Bias (placeholder)";

    return (
      '<div class="forecast-tile" style="background-image:' + tileBackground(pct) + '">' +
        '<div class="forecast-head">' +
          '<div class="ticker">' + escapeHtml(String(symbol)) + "</div>" +
          '<div class="name">' + escapeHtml(String(companyName || "")) + "</div>" +
        "</div>" +
        '<div class="kurs-row"><span class="label">Vortag</span><span class="value">' + escapeHtml(formatMoney(prevResolved, code)) + "</span></div>" +
        '<div class="kurs-row"><span class="label">Heute</span><span class="value ' + (up ? "pct-up" : "pct-down") + '">' + escapeHtml(formatPct(pct)) + "</span></div>" +
        '<div class="kurs-row"><span class="label">Aktuell</span><span class="value">' + escapeHtml(formatMoney(currN, code)) + "</span></div>" +
        '<div class="forecast-meta">' +
          '<div class="forecast-line"><span class="label">Forecast</span><span class="value">' + escapeHtml(verdict) + "</span></div>" +
          '<div class="forecast-line"><span class="label">As-of</span><span class="value">' + escapeHtml(asof) + "</span></div>" +
          '<div class="forecast-line"><span class="label">Sources</span><span class="value">— (noch nicht angebunden)</span></div>' +
        "</div>" +
      "</div>"
    );
  }

  function renderForecast() {
    var host = $("forecastTileHost");
    if (!host) return;

    var arr = Array.isArray(LAST_STOCK_ITEMS) ? LAST_STOCK_ITEMS : [];
    if (!arr.length) {
      setForecastHeader("Prognose", "Keine Kursdaten geladen.", "Tracking • 15 Monate • Nexxor");
      host.innerHTML = '<div class="notice">Forecast wartet auf Kursdaten.</div>';
      return;
    }

    var preferred = ["NDA.DE", "NDA"];
    var picked = null;

    for (var p = 0; p < preferred.length; p++) {
      var sym = preferred[p].toUpperCase();
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && String(arr[i].symbol).toUpperCase() === sym) { picked = arr[i]; break; }
      }
      if (picked) break;
    }

    var sorted = arr.slice().sort(function (a, b) {
      var ap = (a && a.pct !== null && a.pct !== undefined) ? Number(a.pct) : 0;
      var bp = (b && b.pct !== null && b.pct !== undefined) ? Number(b.pct) : 0;
      return bp - ap;
    });

    var it = picked || sorted[0];
    var sym2 = it ? String(it.symbol || "").trim() : "";

    if (!sym2) {
      setForecastHeader("Prognose", "Keine Symbole in Kursdaten.", "Tracking • 15 Monate • Nexxor");
      host.innerHTML = '<div class="notice">Forecast: keine Symbole.</div>';
      return;
    }

    setForecastHeader("Prognose", "Placeholder (Forecast-API kommt als nächstes).", "Tracking • 15 Monate • Nexxor");
    host.innerHTML = buildForecastTileHTML(sym2, "");
  }

  // ---------- Loader ----------
  async function loadStocks() {
    try {
      var r = await fetch("/stocks?ts=" + Date.now(), { cache: "no-store" });
      var j = await r.json();

      var norm = normalizeStocksPayload(j);
      setLastUpdate(norm.asof || "--");

      LAST_STOCK_ITEMS = Array.isArray(norm.items) ? norm.items : [];
      renderTiles(LAST_STOCK_ITEMS);
    } catch (e) {
      console.error("loadStocks failed:", e);
      setLastUpdate(null);
      var host = findTilesHost();
      if (host) host.innerHTML = '<div class="notice">Daten nicht geladen.</div>';
      LAST_STOCK_ITEMS = [];
      renderSystemPanel([]);
    } finally {
      renderForecast();
    }
  }

  async function loadTopics() {
    try {
      var r2 = await fetch("/topics?ts=" + Date.now(), { cache: "no-store" });
      var j2 = await r2.json();
      renderTopics(j2.items || j2 || []);
    } catch (e) {
      console.error("loadTopics failed:", e);
      renderTopics([]);
    }
  }

  async function loadAll() {
    updateClockLine();
    await Promise.all([
      loadStocks().catch(function () { return null; }),
      loadTopics().catch(function () { return null; })
    ]);
  }

  // ---------- Promo Rotator ----------
  function initPromoBanner() {
    var titleEl = $("promoTitle");
    var textEl = $("promoText");
    var footEl = $("promoFooter");
    var banner = $("promoBanner");
    if (!titleEl || !textEl || !footEl || !banner) return;

    var slides = [
      { title: "Nexxor macht Fakten sicher.", text: "Proof-first statt Meinung. Quellen müssen sichtbar sein.", foot: "Evidence • Transparency • Audit" },
      { title: "Verified heißt: mehrfach belegt.", text: "VERIFIED erst nach unabhängiger Bestätigung + Konflikt-Markierung.", foot: "Sources • Cross-check • Conflicts" },
      { title: "Signal statt Lärm.", text: "Was ist passiert, warum relevant, welche Daten stützen es?", foot: "Clarity • Context • Data" },
      { title: "Quellen sichtbar – sofort.", text: "Keine Blackbox. Jede Karte zeigt Referenzen (inkl. Datum/As-of).", foot: "Citations • As-of • Traceability" },
      { title: "Ein Dashboard. Ein Standard.", text: "Stocks, Topics, Verifikation – konsistent im Look & Feel.", foot: "Consistency • UX • Trust" }
    ];

    var FADE_MS = 700;
    var ROTATE_MS = 13000;
    var i = 0;

    function applySlide(s) {
      banner.classList.remove("promo-fade-in");
      banner.classList.add("promo-fade-out");

      setTimeout(function () {
        titleEl.textContent = s.title;
        textEl.textContent = s.text;
        footEl.textContent = s.foot;

        banner.classList.remove("promo-fade-out");
        banner.classList.add("promo-fade-in");
      }, FADE_MS);
    }

    applySlide(slides[0]);

    setInterval(function () {
      i = (i + 1) % slides.length;
      applySlide(slides[i]);
    }, ROTATE_MS);
  }

  // ---------- Boot ----------
  function boot() {
    updateClockLine();
    setInterval(updateClockLine, 1000);

    initPromoBanner();

    var btn = $("refreshBtn");
    if (btn) btn.addEventListener("click", function () { loadAll(); });

    loadAll();

    var DAY_MS = 24 * 60 * 60 * 1000;
    setInterval(loadAll, DAY_MS);
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
