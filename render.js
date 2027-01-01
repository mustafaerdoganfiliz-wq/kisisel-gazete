/* Kişisel Sabah Gazetesi: veriden tek sayfalık gazete HTML'i üretir.
   Hem telefondaki uygulama hem de örnek PDF aynı dosyayı kullanır. */
var GAZETE = (function () {
  var GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
  var AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos",
    "Eylül", "Ekim", "Kasım", "Aralık"];
  var TAS = { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙", k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };

  function e(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function tarihYazisi(iso) {
    var p = iso.split("-"), t = new Date(+p[0], +p[1] - 1, +p[2]);
    return t.getDate() + " " + AYLAR[t.getMonth()] + " " + t.getFullYear() + ", " + GUNLER[t.getDay()];
  }
  var HICRI_AYLAR = ["Muharrem", "Safer", "Rebiülevvel", "Rebiülahir", "Cemaziyelevvel", "Cemaziyelahir",
    "Recep", "Şaban", "Ramazan", "Şevval", "Zilkade", "Zilhicce"];
  function hicriTablo(y, m, d) {   // tablo usulü hesap (Intl desteklemezse)
    function iJD(y, m, d) { return d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + 1948439.5 - 1; }
    if (m < 3) { y--; m += 12; }
    var a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4);
    var jd = Math.floor(Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5) + 0.5;
    var hy = Math.floor((30 * (jd - 1948439.5) + 10646) / 10631);
    var hm = Math.min(12, Math.ceil((jd - (29 + iJD(hy, 1, 1))) / 29.5) + 1);
    return [jd - iJD(hy, hm, 1) + 1, hm, hy];
  }
  function hicri(iso) {
    var p = iso.split("-"), g = [+p[0], +p[1], +p[2]], h = null;
    try {
      var parcalar = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" })
        .formatToParts(new Date(g[0], g[1] - 1, g[2], 12)), v = {};
      parcalar.forEach(function (x) { v[x.type] = parseInt(x.value, 10); });
      if (v.year > 1400 && v.year < 1600 && v.month >= 1 && v.month <= 12 && v.day >= 1 && v.day <= 30) h = [v.day, v.month, v.year];
    } catch (x) { }
    if (!h) h = hicriTablo(g[0], g[1], g[2]);
    return h[0] + " " + HICRI_AYLAR[h[1] - 1] + " " + h[2];
  }
  function haberHTML(h, baslikEtiketi) {
    return '<div class="haber"><' + baslikEtiketi + ">" + e(h.baslik) + "</" + baslikEtiketi + ">" +
      (h.ozet ? "<p>" + e(h.ozet) + ' <span class="kaynak">' + e(h.kaynak || "") + "</span></p>" : "") + "</div>";
  }
  function bolumHTML(b, adet) {
    if (!b || !b.haberler || !b.haberler.length) return "";
    var s = '<div class="etiket">' + e(b.ad) + "</div>";
    b.haberler.slice(0, adet).forEach(function (h) { s += haberHTML(h, "h4"); });
    return s;
  }
  function tahtaHTML(fen) {
    var satirlar = fen.split(" ")[0].split("/"), s = '<table class="tahta">';
    satirlar.forEach(function (satir, r) {
      s += '<tr><td class="n">' + (8 - r) + "</td>";
      var f = 0;
      for (var i = 0; i < satir.length; i++) {
        var ch = satir[i];
        if (/\d/.test(ch)) {
          for (var j = 0; j < +ch; j++) { s += '<td class="' + ((r + f) % 2 ? "k" : "a") + '"></td>'; f++; }
        } else { s += '<td class="' + ((r + f) % 2 ? "k" : "a") + '">' + TAS[ch] + "</td>"; f++; }
      }
      s += "</tr>";
    });
    s += '<tr class="harf"><td class="n"></td>';
    "abcdefgh".split("").forEach(function (h) { s += "<td>" + h + "</td>"; });
    return s + "</tr></table>";
  }

  /* d: veri nesnesi; ayar: {gundemAdet, bolumAdet} (sayfaya sığdırmak için) */
  function render(d, ayar) {
    ayar = ayar || {};
    var gundemAdet = ayar.gundemAdet != null ? ayar.gundemAdet : 6;
    var bolumAdet = ayar.bolumAdet != null ? ayar.bolumAdet : 3;
    var h = d.hava, s = "";
    s += '<div class="sayfa">';
    s += '<div class="kunye"><div class="ust"><span>Sayı ' + e(d.sayi || 1) + "</span><span>" +
      e(d.sehir || (h && h.sehir) || "") + (d.sehir || h ? " baskısı" : "") + "</span></div>" +
      "<h1>" + e(d.ad) + '</h1><div class="slogan">Her sabah sana özel hazırlanan gazete</div></div>';
    s += '<div class="tarihbar"><span class="miladi">' + e(tarihYazisi(d.tarih)) + '</span><span class="hicri">' + e(hicri(d.tarih)) +
      " (Hicri)</span><span>" + (h ? e(h.sehir) + " · " + e(h.ikon || "") + " " + e(h.min) + "° / " + e(h.max) + "°" : "") + "</span></div>";

    // ÜST BLOK: manşet + gündem | yan sütun
    var gundem = (d.bolumler || []).filter(function (b) { return b.ad === "Gündem"; })[0];
    s += '<div class="ust-blok"><div class="manset-blok">';
    if (d.manset) {
      s += '<div class="etiket">Manşet</div><h2 class="manset">' + e(d.manset.baslik) + "</h2>";
      if (d.manset.gorsel) s += '<img class="manset-gorsel" src="' + e(d.manset.gorsel) + '" alt="">';
      s += '<div class="manset-ozet"><p>' + e(d.manset.ozet) + ' <span class="kaynak">' + e(d.manset.kaynak || "") + "</span></p></div>";
    }
    if (gundem && gundem.haberler.length) {
      s += '<div class="etiket" style="margin-top:2mm">Gündem</div><div class="gundem-liste">';
      gundem.haberler.slice(0, gundemAdet).forEach(function (x) { s += haberHTML(x, "h3"); });
      s += "</div>";
    }
    s += '</div><div class="yan">';
    if (h) {
      s += '<div class="etiket">Hava durumu · ' + e(h.sehir) + "</div>" +
        '<div class="hava-buyuk"><span class="ikon">' + e(h.ikon || "") + '</span><span class="derece">' + e(h.max) +
        '°</span><span class="min">/ ' + e(h.min) + "°</span></div>" +
        '<div class="kucuk"><b>' + e(h.durum) + "</b>" +
        (h.yagis != null ? ". Yağış ihtimali %" + e(h.yagis) : "") +
        (h.ruzgar != null ? ", rüzgâr " + e(h.ruzgar) + " km/sa" : "") + ".</div>";
      if (h.saatlik && h.saatlik.length) {
        s += '<table class="tablo"><tr>' + h.saatlik.map(function (x) { return "<th>" + e(x.saat) + "</th>"; }).join("") +
          "</tr><tr>" + h.saatlik.map(function (x) { return '<td><span class="ik">' + e(x.ikon || "") + "</span> " + e(x.derece) + "°</td>"; }).join("") + "</tr></table>";
      }
      if (h.gunler && h.gunler.length) {
        s += '<table class="tablo">' + h.gunler.map(function (g) {
          return '<tr><td class="sol" style="font-weight:normal">' + e(g.gun) + '</td><td class="ik">' + e(g.ikon || "") +
            "</td><td>" + e(g.min) + "° / " + e(g.max) + "°</td></tr>";
        }).join("") + "</table>";
      }
      if (h.dogum) s += '<div class="kucuk">Gün doğumu ' + e(h.dogum) + ", batımı " + e(h.batim) + ".</div>";
      if (h.not) s += '<div class="kucuk"><i>' + e(h.not) + "</i></div>";
    }
    if (d.namaz && d.namaz.length) {
      s += '<div class="etiket" style="margin-top:2mm">Namaz vakitleri</div><table class="tablo"><tr>' +
        d.namaz.slice(0, 3).map(function (n) { return "<th>" + e(n[0]) + "</th>"; }).join("") + "</tr><tr>" +
        d.namaz.slice(0, 3).map(function (n) { return "<td>" + e(n[1]) + "</td>"; }).join("") + "</tr><tr>" +
        d.namaz.slice(3).map(function (n) { return "<th>" + e(n[0]) + "</th>"; }).join("") + "</tr><tr>" +
        d.namaz.slice(3).map(function (n) { return "<td>" + e(n[1]) + "</td>"; }).join("") + "</tr></table>";
    }
    if (d.doviz && d.doviz.length) {
      var tek = d.doviz.every(function (x) { return x.alis == null; });
      s += '<div class="etiket" style="margin-top:2mm">Piyasalar</div><table class="tablo"><tr><th class="sol"></th>' +
        (tek ? "<th>TL</th>" : "<th>Alış</th><th>Satış</th>") + "</tr>" +
        d.doviz.map(function (x) {
          return '<tr><td class="sol" style="font-weight:normal">' + e(x.ad) + "</td>" +
            (tek ? "" : "<td>" + e(x.alis) + "</td>") + "<td>" + e(x.satis) + "</td></tr>";
        }).join("") + '</table><div class="kucuk">' + e(d.dovizNot || "TCMB gösterge kurları") + "</div>";
    }
    if (d.satranc) {
      s += '<div class="etiket" style="margin-top:2mm">Günün bulmacası · Satranç</div><h4 style="text-align:center">' + e(d.satranc.gorev) + "</h4>" +
        tahtaHTML(d.satranc.fen) + '<div class="kaynak" style="text-align:center">' + e(d.satranc.kaynak || "") +
        " · Çözüm en altta</div>";
    }
    s += "</div></div>";

    // ORTA BLOK: diğer bölümler
    var digerleri = (d.bolumler || []).filter(function (b) { return b.ad !== "Gündem" && b.haberler && b.haberler.length; });
    var sira1 = digerleri.slice(0, 3), sira2 = ayar.ikinciSira === false ? [] : digerleri.slice(3, 6);
    if (sira1.length) {
      s += '<div class="orta-blok">' + sira1.map(function (b) { return "<div>" + bolumHTML(b, bolumAdet) + "</div>"; }).join("") + "</div>";
    }
    if (sira2.length) {
      s += '<div class="orta-blok">' + sira2.map(function (b) { return "<div>" + bolumHTML(b, Math.max(1, bolumAdet - 1)) + "</div>"; }).join("") + "</div>";
    }

    // ALT BLOK: takvim + yapılacaklar | satranç | tarihte bugün + söz
    s += '<div class="alt-blok"><div>';
    if (d.takvim) {
      s += '<div class="etiket">Bugün takviminde</div>';
      s += d.takvim.length ? '<ul class="liste">' + d.takvim.map(function (t) {
        return "<li><b>" + e(t.saat) + "</b> " + e(t.baslik) + (t.yer ? ' <span class="kaynak">· ' + e(t.yer) + "</span>" : "") + "</li>";
      }).join("") + "</ul>" : "<p>Bugün takviminde planlı bir şey yok. Gün senin.</p>";
    }
    if (d.notlar && d.notlar.length) {
      s += '<div class="etiket" style="margin-top:1.5mm">Yapılacaklar</div><ul class="liste">' +
        d.notlar.map(function (n) { return '<li><span class="kutu">☐</span> ' + e(n) + "</li>"; }).join("") + "</ul>";
    }
    if (d.eposta && d.eposta.length) {
      s += '<div class="etiket" style="margin-top:1.5mm">E-posta masası</div>' +
        d.eposta.map(function (x) { return "<p><b>" + e(x.baslik) + "</b> " + e(x.not || "") + "</p>"; }).join("");
    }
    s += "</div><div>";
    if (d.tarihte && d.tarihte.length) {
      s += '<div class="etiket">Tarihte bugün</div><ul class="liste tarihte">' +
        d.tarihte.map(function (t) { return "<li><b>" + e(t.yil) + "</b> " + e(t.metin) + "</li>"; }).join("") + "</ul>";
    }
    s += "</div><div>";
    if (d.soz) {
      s += '<div class="etiket">Günün sözü</div><div class="soz">“' + e(d.soz.metin) + '”</div>' +
        (d.soz.sahip ? '<div class="soz-sahip">' + e(d.soz.sahip) + "</div>" : "");
    }
    s += "</div></div>";

    s += '<div class="altbilgi"><span>' + (d.satranc && d.satranc.cozum ? "<b>SATRANÇ ÇÖZÜMÜ:</b> " + e(d.satranc.cozum) : "") +
      "</span><span>Hazırlanma: " + e(d.hazirlanma || "") + "</span></div>";
    s += "</div>";
    return s;
  }
  return { render: render, tarihYazisi: tarihYazisi, hicri: hicri };
})();
if (typeof module !== "undefined") module.exports = GAZETE;
