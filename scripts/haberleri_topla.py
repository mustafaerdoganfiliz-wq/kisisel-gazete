#!/usr/bin/env python3
"""GitHub Actions ile düzenli çalışır: haber başlıklarını ve TCMB kurlarını toplayıp data/haberler.json'a yazar.
Tarayıcı bu sitelere doğrudan erişemediği için (CORS) veriler sitenin kendi klasöründen okunur."""
import datetime as dt, html, json, re, urllib.request, xml.etree.ElementTree as ET

KAYNAKLAR = {
    "Manşet": ["https://www.trthaber.com/manset_articles.rss"],
    "Gündem": ["https://www.trthaber.com/gundem_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=guncel",
               "https://feeds.bbci.co.uk/turkce/rss.xml"],
    "Dünya": ["https://www.trthaber.com/dunya_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=dunya"],
    "Ekonomi": ["https://www.trthaber.com/ekonomi_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=ekonomi"],
    "Spor": ["https://www.trthaber.com/spor_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=spor"],
    "Teknoloji": ["https://www.trthaber.com/bilim_teknoloji_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=bilim-teknoloji"],
    "Sağlık": ["https://www.trthaber.com/saglik_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=saglik"],
    "Kültür-Sanat": ["https://www.trthaber.com/kultur_sanat_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=kultur"],
}
AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]

def getir(url):
    r = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 KisiselGazete/1.0"})
    with urllib.request.urlopen(r, timeout=20) as y:
        return y.read()

def temizle(s, n=None):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or "")); s = re.sub(r"\s+", " ", s).strip()
    return (s[:n].rsplit(" ", 1)[0] + "…") if n and len(s) > n else s

def kaynak_adi(u):
    return "TRT Haber" if "trthaber" in u else "Anadolu Ajansı" if "aa.com.tr" in u else "BBC Türkçe" if "bbc" in u else ""

def rss(url, adet=8):
    kok = ET.fromstring(getir(url)); sonuc = []
    for it in kok.iter("item"):
        baslik = temizle(it.findtext("title"))
        if not baslik: continue
        gorsel = ""
        enc = it.find("enclosure")
        if enc is not None and "image" in (enc.get("type") or "image"): gorsel = enc.get("url") or ""
        for el in it:
            if not gorsel and el.tag.endswith(("}content", "}thumbnail")) and el.get("url"): gorsel = el.get("url")
        if not gorsel:
            m = re.search(r'<img[^>]+src=["\']([^"\']+)', it.findtext("description") or "")
            if m: gorsel = m.group(1)
        tarih = ""
        try:
            t = dt.datetime.strptime((it.findtext("pubDate") or "")[:25].strip(), "%a, %d %b %Y %H:%M:%S")
            tarih = f", {t.day} {AYLAR[t.month - 1]}"
        except Exception: pass
        sonuc.append({"baslik": baslik, "ozet": temizle(it.findtext("description"), 260),
                      "kaynak": kaynak_adi(url) + tarih, "gorsel": gorsel if gorsel.startswith("https://") else ""})
        if len(sonuc) >= adet: break
    return sonuc

def doviz():
    kok = ET.fromstring(getir("https://www.tcmb.gov.tr/kurlar/today.xml")); ad = {"USD": "Dolar", "EUR": "Euro", "GBP": "Sterlin"}
    liste = []
    for c in kok.iter("Currency"):
        k = c.get("CurrencyCode")
        if k in ad:
            f = lambda t: f"{float(c.findtext(t)):.2f}".replace(".", ",") if c.findtext(t) else ""
            liste.append({"ad": ad[k], "alis": f("ForexBuying"), "satis": f("ForexSelling")})
    return {"liste": liste, "not": "TCMB gösterge kurları" + (f" ({kok.get('Tarih')})" if kok.get("Tarih") else "")}

veri = {"guncelleme": dt.datetime.utcnow().strftime("%Y-%m-%dT%H:%MZ"), "bolumler": {}}
for ad, liste in KAYNAKLAR.items():
    for u in liste:
        try:
            r = rss(u)
            if r: veri["bolumler"][ad] = r; break
        except Exception as e:
            print("!", ad, u, e)
try: veri["doviz"] = doviz()
except Exception as e: print("! döviz", e)
json.dump(veri, open("data/haberler.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("bölümler:", {k: len(v) for k, v in veri["bolumler"].items()})
