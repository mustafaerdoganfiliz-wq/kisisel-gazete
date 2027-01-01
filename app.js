/* Kişisel Sabah Gazetesi · uygulama mantığı (veri toplama, ayarlar, sayfaya sığdırma, yazdırma) */
(function () {
  var A = window.Android || null;   // Java köprüsü
  var $ = function (id) { return document.getElementById(id); };

  var VARSAYILAN = {
    ad: "Kişisel Gazete", sehir: "", enlem: null, boylam: null, kurulum: false,
    saat: "06:00", alarm: true, otoYazdir: true,
    dunya: true, ekonomi: true, spor: true, tekno: true, saglik: true, kultur: true,
    namaz: false, doviz: true, tarihte: true, satranc: true,
    notlar: "", ics: "", sayi: 0, sonTarih: ""
  };

  var KAYNAKLAR = {
    "Manşet": ["https://www.trthaber.com/manset_articles.rss"],
    "Gündem": ["https://www.trthaber.com/gundem_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=guncel",
      "https://feeds.bbci.co.uk/turkce/rss.xml"],
    "Dünya": ["https://www.trthaber.com/dunya_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=dunya"],
    "Ekonomi": ["https://www.trthaber.com/ekonomi_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=ekonomi"],
    "Spor": ["https://www.trthaber.com/spor_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=spor"],
    "Teknoloji": ["https://www.trthaber.com/bilim_teknoloji_articles.rss",
      "https://www.aa.com.tr/tr/rss/default?cat=bilim-teknoloji"],
    "Sağlık": ["https://www.trthaber.com/saglik_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=saglik"],
    "Kültür-Sanat": ["https://www.trthaber.com/kultur_sanat_articles.rss", "https://www.aa.com.tr/tr/rss/default?cat=kultur"]
  };

  var SOZLER = [
    ["Sabrın sonu selamettir.", "Atasözü"], ["Damlaya damlaya göl olur.", "Atasözü"],
    ["Bugünün işini yarına bırakma.", "Atasözü"], ["İyilik yap denize at, balık bilmezse Hâlık bilir.", "Atasözü"],
    ["Ağaç yaşken eğilir.", "Atasözü"], ["Tatlı dil yılanı deliğinden çıkarır.", "Atasözü"],
    ["Bin işit, bir söyle.", "Atasözü"], ["Bir elin nesi var, iki elin sesi var.", "Atasözü"],
    ["Emek olmadan yemek olmaz.", "Atasözü"], ["Sakla samanı, gelir zamanı.", "Atasözü"],
    ["Her işte bir hayır vardır.", "Atasözü"], ["Yavaş yavaş giden yol alır.", "Atasözü"],
    ["İşleyen demir ışıldar.", "Atasözü"], ["Akıl akıldan üstündür.", "Atasözü"],
    ["Bilmemek ayıp değil, öğrenmemek ayıptır.", "Atasözü"], ["Güler yüz, tatlı söz.", "Atasözü"],
    ["Komşu komşunun külüne muhtaçtır.", "Atasözü"], ["Az olsun, öz olsun.", "Atasözü"]
  ];
  var YEDEK_SATRANC = [
    { fen: "r6k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1", gorev: "Beyaz oynar, 2 hamlede mat eder.",
      cozum: "1. Vg8+! Kxg8 2. Af7# (boğulmuş mat)", kaynak: "Klasik boğulmuş mat kalıbı" },
    { fen: "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16", gorev: "Beyaz oynar, 2 hamlede mat eder.",
      cozum: "16. Vb8+! Axb8 17. Kd8#", kaynak: "Morphy, Opera Oyunu, Paris 1858" }
  ];
  var HAVA = {
    0: ["Açık", "☀"], 1: ["Çoğunlukla açık", "☀"], 2: ["Parçalı bulutlu", "⛅"], 3: ["Kapalı", "☁"],
    45: ["Sisli", "≡"], 48: ["Kırağılı sis", "≡"], 51: ["Hafif çisenti", "☂"], 53: ["Çisenti", "☂"], 55: ["Yoğun çisenti", "☂"],
    61: ["Hafif yağmur", "☂"], 63: ["Yağmurlu", "☂"], 65: ["Kuvvetli yağmur", "☂"], 66: ["Dondurucu yağmur", "☂"],
    67: ["Dondurucu yağmur", "☂"], 71: ["Hafif kar", "❄"], 73: ["Karlı", "❄"], 75: ["Yoğun kar", "❄"], 77: ["Kar taneleri", "❄"],
    80: ["Hafif sağanak", "☂"], 81: ["Sağanak", "☂"], 82: ["Kuvvetli sağanak", "☂"], 85: ["Kar sağanağı", "❄"],
    86: ["Yoğun kar sağanağı", "❄"], 95: ["Gök gürültülü fırtına", "⚡"], 96: ["Dolulu fırtına", "⚡"], 99: ["Dolulu fırtına", "⚡"]
  };
  var GUN_ADI = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

  // ---------------------------------------------------------------- yardımcılar
  function ayarlar() {
    var a = {};
    try { a = JSON.parse((A ? A.ayarOku() : localStorage.getItem("ayar")) || "{}"); } catch (x) { a = {}; }
    for (var k in VARSAYILAN) if (!(k in a)) a[k] = VARSAYILAN[k];
    return a;
  }
  function ayarYaz(a) {
    var s = JSON.stringify(a);
    if (A) A.ayarKaydet(s); else localStorage.setItem("ayar", s);
  }
  function durum(m) { $("durum").textContent = m; }
  function getir(url) {
    // Java tarafı internetten okur (tarayıcı kısıtlarına takılmaz)
    return new Promise(function (ok, hata) {
      setTimeout(function () {
        try {
          if (A) {
            var r = JSON.parse(A.getir(url));
            if (r.ok) ok(r.govde); else hata(new Error(r.hata || "okunamadı"));
          } else {
            fetch(url).then(function (x) { return x.text(); }).then(ok, hata);
          }
        } catch (x) { hata(x); }
      }, 0);
    });
  }
  function temizle(s, uzunluk) {
    var d = document.createElement("div");
    d.innerHTML = String(s || "").replace(/<img[^>]*>/gi, " ");
    var t = (d.textContent || "").replace(/\s+/g, " ").trim();
    if (uzunluk && t.length > uzunluk) t = t.slice(0, uzunluk).replace(/\s+\S*$/, "") + "…";
    return t;
  }
  function bugunISO() {
    var t = new Date();
    return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2);
  }
  function kisaTarih(s) {
    var t = new Date(s);
    if (isNaN(t)) return "";
    return t.getDate() + " " + ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül",
      "Ekim", "Kasım", "Aralık"][t.getMonth()];
  }
  function kaynakAdi(url) {
    if (url.indexOf("trthaber") >= 0) return "TRT Haber";
    if (url.indexOf("aa.com.tr") >= 0) return "Anadolu Ajansı";
    if (url.indexOf("bbc") >= 0) return "BBC Türkçe";
    return "";
  }

  // ---------------------------------------------------------------- veri kaynakları
  function rssOku(url, adet) {
    return getir(url).then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "text/xml");
      var items = doc.getElementsByTagName("item"), sonuc = [];
      for (var i = 0; i < items.length && sonuc.length < adet; i++) {
        var it = items[i];
        var al = function (ad) { var n = it.getElementsByTagName(ad)[0]; return n ? n.textContent : ""; };
        var gorsel = "";
        var enc = it.getElementsByTagName("enclosure")[0];
        if (enc && /image/.test(enc.getAttribute("type") || "image")) gorsel = enc.getAttribute("url") || "";
        if (!gorsel) {
          var m = it.getElementsByTagNameNS("*", "content")[0] || it.getElementsByTagNameNS("*", "thumbnail")[0];
          if (m && m.getAttribute("url")) gorsel = m.getAttribute("url");
        }
        if (!gorsel) { var im = /<img[^>]+src=["']([^"']+)/i.exec(al("description")); if (im) gorsel = im[1]; }
        var baslik = temizle(al("title"));
        if (!baslik) continue;
        sonuc.push({ baslik: baslik, ozet: temizle(al("description"), 260),
          kaynak: kaynakAdi(url) + (al("pubDate") ? ", " + kisaTarih(al("pubDate")) : ""),
          gorsel: /^https:/.test(gorsel) ? gorsel : "" });
      }
      return sonuc;
    });
  }
  var webVeri = null;
  function webHaberleri() {
    if (!webVeri) webVeri = fetch("data/haberler.json?t=" + Math.floor(Date.now() / 6e5)).then(function (r) {
      if (!r.ok) throw new Error("haber dosyası yok"); return r.json(); });
    return webVeri;
  }
  function bolumGetir(ad, adet) {
    if (!A) return webHaberleri().then(function (v) { return ((v.bolumler || {})[ad] || []).slice(0, adet); });
    var liste = KAYNAKLAR[ad], i = 0;
    function dene() {
      if (i >= liste.length) return Promise.resolve([]);
      return rssOku(liste[i++], adet).then(function (r) { return r.length ? r : dene(); }, dene);
    }
    return dene();
  }
  function konumBul(a) {
    if (!a.sehir) return Promise.resolve(a);
    if (a._konumSehir === a.sehir && a.enlem) return Promise.resolve(a);
    return getir("https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=" + encodeURIComponent(a.sehir))
      .then(function (t) {
        var r = JSON.parse(t).results;
        if (r && r.length) { a.enlem = r[0].latitude; a.boylam = r[0].longitude; a._konumSehir = a.sehir; ayarYaz(a); }
        return a;
      }, function () { return a; });
  }
  function havaGetir(a) {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + a.enlem + "&longitude=" + a.boylam +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset" +
      "&hourly=temperature_2m,weather_code&timezone=auto&forecast_days=4";
    return getir(url).then(function (t) {
      var v = JSON.parse(t), g = v.daily, saatlik = [];
      ["09:00", "12:00", "15:00", "18:00", "21:00"].forEach(function (s) {
        var i = v.hourly.time.indexOf(g.time[0] + "T" + s);
        if (i >= 0) saatlik.push({ saat: s.slice(0, 2), derece: Math.round(v.hourly.temperature_2m[i]),
          ikon: (HAVA[v.hourly.weather_code[i]] || ["", ""])[1] });
      });
      var gunler = [];
      for (var k = 1; k < g.time.length; k++) {
        var p = g.time[k].split("-");
        gunler.push({ gun: GUN_ADI[new Date(+p[0], +p[1] - 1, +p[2]).getDay()], ikon: (HAVA[g.weather_code[k]] || ["", ""])[1],
          min: Math.round(g.temperature_2m_min[k]), max: Math.round(g.temperature_2m_max[k]) });
      }
      var h = HAVA[g.weather_code[0]] || ["", ""];
      return { sehir: a.sehir, durum: h[0], ikon: h[1], max: Math.round(g.temperature_2m_max[0]),
        min: Math.round(g.temperature_2m_min[0]), yagis: g.precipitation_probability_max[0],
        ruzgar: Math.round(g.wind_speed_10m_max[0]), dogum: g.sunrise[0].slice(-5), batim: g.sunset[0].slice(-5),
        saatlik: saatlik, gunler: gunler };
    });
  }
  function dovizGetir() {
    if (!A) return webHaberleri().then(function (v) { if (!v.doviz || !v.doviz.liste.length) throw new Error("döviz yok"); return v.doviz; });
    return getir("https://www.tcmb.gov.tr/kurlar/today.xml").then(function (xml) {
      var doc = new DOMParser().parseFromString(xml, "text/xml"), sonuc = [];
      var ad = { USD: "Dolar", EUR: "Euro", GBP: "Sterlin" };
      var kurlar = doc.getElementsByTagName("Currency");
      for (var i = 0; i < kurlar.length; i++) {
        var kod = kurlar[i].getAttribute("CurrencyCode");
        if (!ad[kod]) continue;
        var al = function (t) { var n = kurlar[i].getElementsByTagName(t)[0]; return n ? (+n.textContent).toFixed(2).replace(".", ",") : ""; };
        sonuc.push({ ad: ad[kod], alis: al("ForexBuying"), satis: al("ForexSelling") });
      }
      var tarih = doc.documentElement.getAttribute("Tarih") || "";
      return { liste: sonuc, not: "TCMB gösterge kurları" + (tarih ? " (" + tarih + ")" : "") };
    });
  }
  function namazGetir(a) {
    var t = new Date(), gun = ("0" + t.getDate()).slice(-2) + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + t.getFullYear();
    return getir("https://api.aladhan.com/v1/timings/" + gun + "?method=13&latitude=" + a.enlem + "&longitude=" + a.boylam)
      .then(function (x) {
        var v = JSON.parse(x).data.timings;
        return [["İmsak", v.Fajr], ["Güneş", v.Sunrise], ["Öğle", v.Dhuhr], ["İkindi", v.Asr], ["Akşam", v.Maghrib], ["Yatsı", v.Isha]];
      });
  }
  function satrancGetir() {
    return getir("https://lichess.org/api/puzzle/daily").then(function (x) {
      var v = JSON.parse(x), c = new Chess();
      if (!c.load_pgn(v.game.pgn)) throw new Error("pgn");
      var sira = c.turn() === "w" ? "Beyaz" : "Siyah", fen = c.fen(), cozum = [];
      v.puzzle.solution.forEach(function (u, i) {
        var no = c.fen().split(" ")[5], beyaz = c.turn() === "w";
        var m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        if (!m) return;
        cozum.push((beyaz ? no + ". " : (i === 0 ? no + "... " : "")) + trSan(m.san));
      });
      var mat = (v.puzzle.themes || []).filter(function (t) { return /^mateIn\d/.test(t); })[0];
      return { fen: fen, gorev: mat ? sira + " oynar, " + mat.slice(6) + " hamlede mat eder." : sira + " oynar ve kazanan hamleyi bulur.",
        cozum: cozum.join(" "), kaynak: "Lichess günün bulmacası · puan " + (v.puzzle.rating || "?") };
    });
  }
  function trSan(san) {
    // İngilizce taş harflerini Türkçeye çevirir: Q→V, R→K, B→F, N→A, K(şah)→Ş
    var m = { Q: "V", R: "K", B: "F", N: "A", K: "Ş" };
    return san.replace(/^([QRBNK])/, function (x) { return m[x]; }).replace(/=([QRBN])/, function (x, y) { return "=" + m[y]; });
  }
  function tarihteGetir() {
    var t = new Date(), ay = ("0" + (t.getMonth() + 1)).slice(-2), gun = ("0" + t.getDate()).slice(-2);
    return getir("https://tr.wikipedia.org/api/rest_v1/feed/onthisday/selected/" + ay + "/" + gun).then(function (x) {
      var liste = (JSON.parse(x).selected || []).map(function (o) { return { yil: o.year, metin: temizle(o.text, 140) }; });
      return liste.slice(0, 3);
    });
  }
  function takvimGetir(adres) {
    return getir(adres).then(function (metin) {
      metin = metin.replace(/\r?\n[ \t]/g, "");
      var bugun = new Date(); bugun.setHours(0, 0, 0, 0);
      var kisalt = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"][bugun.getDay()];
      var sonuc = [], bloklar = metin.split("BEGIN:VEVENT").slice(1);
      bloklar.forEach(function (b) {
        b = b.split("END:VEVENT")[0];
        var alan = {};
        b.split(/\r?\n/).forEach(function (s) { var i = s.indexOf(":"); if (i > 0) alan[s.slice(0, i).split(";")[0]] = s.slice(i + 1); });
        if (!alan.DTSTART) return;
        var v = alan.DTSTART.trim(), tumGun = v.length === 8, bas;
        if (tumGun) bas = new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8));
        else if (/Z$/.test(v)) bas = new Date(Date.UTC(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8), +v.slice(9, 11), +v.slice(11, 13)));
        else bas = new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8), +v.slice(9, 11), +v.slice(11, 13));
        var gunBas = new Date(bas); gunBas.setHours(0, 0, 0, 0);
        var uygun = gunBas.getTime() === bugun.getTime(), kural = alan.RRULE || "";
        if (!uygun && kural && gunBas <= bugun) {
          var son = /UNTIL=(\d{8})/.exec(kural);
          if (!son || new Date(+son[1].slice(0, 4), +son[1].slice(4, 6) - 1, +son[1].slice(6, 8)) >= bugun) {
            if (/FREQ=DAILY/.test(kural)) uygun = true;
            else if (/FREQ=WEEKLY/.test(kural)) {
              var g = /BYDAY=([A-Z,]+)/.exec(kural);
              uygun = g ? g[1].split(",").indexOf(kisalt) >= 0 : bas.getDay() === bugun.getDay();
            }
          }
        }
        if (uygun) sonuc.push({ saat: tumGun ? "Tüm gün" : ("0" + bas.getHours()).slice(-2) + ":" + ("0" + bas.getMinutes()).slice(-2),
          baslik: (alan.SUMMARY || "Etkinlik").replace(/\\,/g, ","), yer: (alan.LOCATION || "").replace(/\\,/g, ",").slice(0, 50) });
      });
      return sonuc.sort(function (x, y) { return (x.saat === "Tüm gün" ? "0" : x.saat) < (y.saat === "Tüm gün" ? "0" : y.saat) ? -1 : 1; });
    });
  }

  // ---------------------------------------------------------------- gazeteyi hazırla
  var sonVeri = null;
  function hazirla() {
    var a = ayarlar();
    $("ustAd").textContent = a.ad;
    durum("Gazete hazırlanıyor… (haberler, hava durumu, bulmaca)");
    var bugun = bugunISO();
    if (a.sonTarih !== bugun) { a.sayi = (a.sayi || 0) + 1; a.sonTarih = bugun; ayarYaz(a); }
    var t = new Date();
    var d = { ad: a.ad, tarih: bugun, sayi: a.sayi, sehir: a.sehir,
      hazirlanma: ("0" + t.getHours()).slice(-2) + ":" + ("0" + t.getMinutes()).slice(-2) + ", " + t.toLocaleDateString("tr-TR"),
      bolumler: [], notlar: (a.notlar || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean),
      soz: (function () { var s = SOZLER[Math.floor(Date.now() / 864e5) % SOZLER.length]; return { metin: s[0], sahip: s[1] }; })() };
    var hatalar = [];
    function yakala(ad) { return function (x) { hatalar.push(ad); return null; }; }
    var secili = [["Dünya", a.dunya], ["Ekonomi", a.ekonomi], ["Spor", a.spor], ["Teknoloji", a.tekno],
      ["Sağlık", a.saglik], ["Kültür-Sanat", a.kultur]]
      .filter(function (x) { return x[1]; }).map(function (x) { return x[0]; });

    return konumBul(a).then(function (a) {
      var isler = [
        (a.enlem ? havaGetir(a) : Promise.reject(new Error("konum"))).then(function (h) { d.hava = h; }, yakala("hava durumu (şehir bulunamadı olabilir)")),
        bolumGetir("Manşet", 3).then(function (r) { d._manset = r; }, function () { d._manset = []; }),
        bolumGetir("Gündem", 8).then(function (r) { d.bolumler.unshift({ ad: "Gündem", haberler: r }); }, yakala("gündem"))
      ];
      secili.forEach(function (ad) {
        isler.push(bolumGetir(ad, 4).then(function (r) { if (r.length) d.bolumler.push({ ad: ad, haberler: r }); }, yakala(ad)));
      });
      if (a.doviz) isler.push(dovizGetir().then(function (x) { d.doviz = x.liste; d.dovizNot = x.not; }, yakala("döviz")));
      if (a.namaz && a.enlem) isler.push(namazGetir(a).then(function (x) { d.namaz = x; }, yakala("namaz vakitleri")));
      if (a.tarihte) isler.push(tarihteGetir().then(function (x) { d.tarihte = x; }, yakala("tarihte bugün")));
      if (a.satranc) isler.push(satrancGetir().then(function (x) { d.satranc = x; }, function () {
        d.satranc = YEDEK_SATRANC[Math.floor(Date.now() / 864e5) % YEDEK_SATRANC.length]; }));
      if (a.ics) isler.push(takvimGetir(a.ics).then(function (x) { d.takvim = x; }, yakala("takvim")));
      return Promise.all(isler);
    }).then(function () {
      // bölümleri ayarlardaki sıraya koy
      var sira = ["Gündem", "Dünya", "Ekonomi", "Spor", "Teknoloji", "Sağlık", "Kültür-Sanat"];
      d.bolumler.sort(function (x, y) { return sira.indexOf(x.ad) - sira.indexOf(y.ad); });
      var gundem = d.bolumler[0] && d.bolumler[0].ad === "Gündem" ? d.bolumler[0].haberler : [];
      var adaylar = (d._manset || []).concat(gundem);
      var manset = adaylar.filter(function (h) { return h.gorsel; })[0] || adaylar[0];
      if (manset) {
        d.manset = manset;
        if (d.bolumler[0] && d.bolumler[0].ad === "Gündem")
          d.bolumler[0].haberler = gundem.filter(function (h) { return h.baslik !== manset.baslik; });
      }
      delete d._manset;
      sonVeri = d;
      return ciz(d).then(function () {
        durum(hatalar.length ? "Hazır. Alınamayanlar: " + hatalar.join(", ") + "." : "Gazeten hazır.");
        return d;
      });
    });
  }

  function gorselleriBekle(kap) {
    var resimler = kap.getElementsByTagName("img");
    return Promise.all(Array.prototype.map.call(resimler, function (img) {
      return new Promise(function (ok) {
        if (img.complete) return ok();
        img.onload = ok; img.onerror = function () { img.parentNode && img.parentNode.removeChild(img); ok(); };
        setTimeout(ok, 8000);
      });
    }));
  }
  function tasiyorMu(kap) {
    var sayfa = kap.querySelector(".sayfa"), alt = kap.querySelector(".altbilgi");
    if (!sayfa || !alt || !sayfa.getBoundingClientRect().height) return false;
    var sinir = alt.getBoundingClientRect().top;
    var bloklar = sayfa.children, enAlt = 0;
    for (var i = 0; i < bloklar.length; i++) {
      if (bloklar[i] === alt) continue;
      enAlt = Math.max(enAlt, bloklar[i].getBoundingClientRect().bottom);
    }
    return enAlt > sinir - 2;
  }
  function ciz(d) {
    var kap = $("onizleme");
    kap.style.width = ""; kap.style.height = "";
    // sayfaya sığana kadar haber sayısını azalt
    var denemeler = [[6, 4, true], [6, 3, true], [4, 3, true], [4, 2, true], [6, 3, false], [4, 3, false], [4, 2, false],
      [2, 2, false], [2, 1, false], [0, 1, false]];
    var i = 0;
    function dene() {
      var p = denemeler[Math.min(i, denemeler.length - 1)];
      kap.innerHTML = GAZETE.render(d, { gundemAdet: p[0], bolumAdet: p[1], ikinciSira: p[2] });
      return gorselleriBekle(kap).then(function () {
        if (tasiyorMu(kap) && i < denemeler.length - 1) { i++; return dene(); }
        if (tasiyorMu(kap) && d.manset && d.manset.gorsel) { d.manset.gorsel = ""; i = 0; return dene(); }
      });
    }
    return (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(dene).then(olcekle);
  }
  function olcekle() {
    var kap = $("onizleme"), sayfa = kap.querySelector(".sayfa");
    if (!sayfa) return;
    var olcek = Math.min(1, (window.innerWidth - 12) / sayfa.offsetWidth);
    sayfa.style.transformOrigin = "0 0";
    sayfa.style.transform = "scale(" + olcek + ")";
    kap.style.width = (sayfa.offsetWidth * olcek) + "px";
    kap.style.height = (sayfa.offsetHeight * olcek) + "px";
  }
  window.addEventListener("resize", olcekle);

  function yazdir() {
    if (!sonVeri) return;
    if (A) A.yazdir(); else window.print();
  }

  // ---------------------------------------------------------------- ayarlar ekranı
  function ayarAc() {
    var a = ayarlar();
    $("aAd").value = a.ad; $("aSehir").value = a.sehir; $("aSaat").value = a.saat;
    $("aAlarm").checked = a.alarm; $("aOtoYazdir").checked = a.otoYazdir;
    $("bDunya").checked = a.dunya; $("bEkonomi").checked = a.ekonomi; $("bSpor").checked = a.spor; $("bTekno").checked = a.tekno;
    $("bSaglik").checked = a.saglik; $("bKultur").checked = a.kultur;
    $("aNamaz").checked = a.namaz; $("aDoviz").checked = a.doviz; $("aTarihte").checked = a.tarihte; $("aSatranc").checked = a.satranc;
    $("aNotlar").value = a.notlar; $("aIcs").value = a.ics;
    $("ayarlar").style.display = "block"; $("onizleme").style.display = "none";
  }
  function ayarKapat() {
    if (!ayarlar().kurulum) return;   // ilk kurulumda şehir girilmeden kapanmaz
    $("hosgeldin").style.display = "none";
    $("ayarlar").style.display = "none"; $("onizleme").style.display = "block";
  }
  function ayarKaydet() {
    var a = ayarlar();
    a.ad = $("aAd").value.trim() || VARSAYILAN.ad;
    var yeniSehir = $("aSehir").value.trim();
    if (!yeniSehir) { $("aSehir").focus(); $("aSehir").style.borderColor = "#c00"; return; }
    if (yeniSehir !== a.sehir) { a.sehir = yeniSehir; a._konumSehir = ""; }
    a.kurulum = true;
    a.saat = $("aSaat").value || "06:00"; a.alarm = $("aAlarm").checked; a.otoYazdir = $("aOtoYazdir").checked;
    a.dunya = $("bDunya").checked; a.ekonomi = $("bEkonomi").checked; a.spor = $("bSpor").checked; a.tekno = $("bTekno").checked;
    a.saglik = $("bSaglik").checked; a.kultur = $("bKultur").checked;
    a.namaz = $("aNamaz").checked; a.doviz = $("aDoviz").checked; a.tarihte = $("aTarihte").checked; a.satranc = $("aSatranc").checked;
    a.notlar = $("aNotlar").value; a.ics = $("aIcs").value.trim();
    ayarYaz(a);
    alarmGuncelle(a);
    ayarKapat();
    hazirla();
  }
  function alarmGuncelle(a) {
    if (!A) return;   // iPhone'da sabah açılışı Kestirmeler otomasyonuyla yapılır
    var p = (a.saat || "06:00").split(":");
    A.alarmKur(+p[0], +p[1], !!a.alarm);
  }

  $("btnYenile").onclick = function () { hazirla(); };
  $("btnYazdir").onclick = yazdir;
  $("btnAyar").onclick = ayarAc;
  $("btnIptal").onclick = ayarKapat;
  $("btnKaydet").onclick = ayarKaydet;

  var ilk = ayarlar();
  if (!ilk.kurulum) {
    $("hosgeldin").style.display = "block";
    ayarAc();
    durum("Hoş geldin! Gazeteni hazırlamak için şehrini yaz ve Kaydet'e dokun.");
    return;
  }
  alarmGuncelle(ilk);
  hazirla().then(function () {
    if (A && A.otomatikMi() && ilk.otoYazdir) yazdir();
  }, function (x) { durum("Gazete hazırlanamadı: " + x.message); });
})();
