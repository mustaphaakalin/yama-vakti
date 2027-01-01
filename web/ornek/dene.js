/* API sayfasındaki deneme kutusu. Metin yalnızca textContent ile yazılır. */
(function () {
  var f = document.getElementById('dene');
  var o = document.getElementById('sonuc');
  if (!f || !o || !window.fetch) return;
  var tr = document.documentElement.lang === 'tr';
  var M = tr ? {
    bekle: 'Bakılıyor…', hata: 'Şu an cevap alınamadı. Biraz sonra yeniden dene.', urun: 'Ürün adını yaz, örneğin OpenSSH.', surum: 'Sürüm numarasını yaz, örneğin 10.6.',
    yok: 'Son kayıtlarda bu adla bir ürün yok. Adı CVE kaydındaki gibi yaz. Bu, güvende olduğun anlamına gelmez.',
    et: function (n) { return n + ' açık bu sürümü etkiliyor.'; }, temiz: 'Son kayıtlarda bu sürümü etkilediği kesin olan açık yok. Bu, güvende olduğun anlamına gelmez.',
    be: function (n) { return n + ' kayıtta veri yetersiz, etkilenip etkilenmediği belirlenemedi.'; }, ilk: 'Etkilenmeyen ilk sürüm: ', fazla: function (n) { return 'En öncelikli ' + n + ' kayıt gösteriliyor.'; }, ham: 'API cevabını gör (JSON)',
    des: function (a, g, b) { return b ? a + ': üretici desteği ' + (g ? g + ' tarihinde ' : '') + 'bitti. Yeni yamalar gelmeyebilir.' : a + ': üretici desteği ' + g + ' tarihinde bitiyor.'; },
    p: { now: 'Hemen', this_week: 'Bu hafta', plan: 'Planla', not_urgent: 'Acil değil' }
  } : {
    bekle: 'Checking…', hata: 'No response right now. Try again shortly.', urun: 'Enter a product name, for example OpenSSH.', surum: 'Enter a version number, for example 10.6.',
    yok: 'No recent record uses this product name. Write it as it appears in CVE records. This does not mean you are safe.',
    et: function (n) { return n === 1 ? '1 flaw affects this version.' : n + ' flaws affect this version.'; }, temiz: 'No recent flaw is confirmed to affect this version. This does not mean you are safe.',
    be: function (n) { return (n === 1 ? '1 record does' : n + ' records do') + ' not have enough data to tell.'; }, ilk: 'First unaffected version: ', fazla: function (n) { return 'Showing the ' + n + ' highest-priority records.'; }, ham: 'See the API response (JSON)',
    des: function (a, g, b) { return b ? a + ': vendor support ended' + (g ? ' on ' + g : '') + '. New patches may not come.' : a + ': vendor support ends on ' + g + '.'; },
    p: { now: 'Now', this_week: 'This week', plan: 'Plan', not_urgent: 'Not urgent' }
  };
  var GOSTER = 10;
  var sira = 0;
  function el(ad, metin, ust) { var e = document.createElement(ad); if (metin) e.textContent = metin; if (ust) ust.appendChild(e); return e; }
  function gun(s) { return s ? new Date(s + 'T00:00:00Z').toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; }
  function yaz(metin) { o.textContent = ''; el('p', metin, o); }
  f.hidden = false;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var no = ++sira;
    var q = '/api/v1/check?product=' + encodeURIComponent(f.elements.product.value.trim()) + '&version=' + encodeURIComponent(f.elements.version.value.trim());
    yaz(M.bekle);
    fetch(q).then(function (r) { return r.json(); }).then(function (v) {
      if (no !== sira) return;
      if (v.error) { yaz(v.error.code === 'invalid_product' ? M.urun : v.error.code === 'invalid_version' ? M.surum : M.hata); return; }
      o.textContent = '';
      el('strong', !v.product_found ? M.yok : v.counts.affected ? M.et(v.counts.affected) : M.temiz, el('p', '', o));
      if (v.support) el('p', M.des(v.product + ' ' + v.version, gun(v.support.end_date), v.support.ended), o);
      if (v.counts.unknown) el('p', M.be(v.counts.unknown), o);
      var l = v.affected.slice(0, GOSTER);
      if (v.counts.affected > l.length) el('p', M.fazla(l.length), o);
      if (l.length) {
        var u = el('ul', '', o);
        l.forEach(function (k) {
          var s = el('li', '', u);
          var a = el('a', k.id, s);
          a.href = '/#' + encodeURIComponent(k.id);
          s.appendChild(document.createTextNode(' · ' + (M.p[k.priority] || k.priority) + (k.cvss === null ? '' : ' · CVSS ' + k.cvss.toFixed(1).replace('.', tr ? ',' : '.'))));
          el('div', k.title, s).lang = 'en';
          if (k.first_unaffected_version) el('div', M.ilk + k.first_unaffected_version, s);
        });
      }
      el('a', M.ham, el('p', '', o)).href = q;
    }).catch(function () { if (no === sira) yaz(M.hata); });
  });
})();
