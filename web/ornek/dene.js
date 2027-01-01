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
    dsurum: 'Paketin tam sürümünü yaz, örneğin 1:9.6p1-3ubuntu13.5.', dyok: function (a, g) { return a + ': ' + g + ' için elimizde bu paketin duyurusu yok, yamalı olup olmadığı belirlenemez. Kaynak paket adını yazdığından emin ol.'; },
    gun: function (n) { return n + ' açık için güncelleme gerekiyor.'; }, yama: function (n) { return n + ' açık sende yamalı.'; }, dbe: function (n) { return n + ' kayıt için elimizde bu dağıtımın duyurusu yok; belirlenemedi.'; }, dbel: function (n) { return n + ' kayıt belirlenemedi.'; },
    dtemiz: 'Bildiğimiz duyurulara göre bekleyen güncelleme yok. Bu, güvende olduğun anlamına gelmez.', dbil: 'Bu sürüm seçtiğin dağıtımın deposundan gelmiş gibi görünmüyor ya da eksik yazılmış; karşılaştırılamadı.',
    enson: function (s, no) { return 'Bildiğimiz en yeni güvenlik güncellemesi: ' + s + ' (' + no + ')'; }, kur: 'Şu sürüme güncelle: ', pro: ', Ubuntu Pro gerekir',
    p: { now: 'Hemen', this_week: 'Bu hafta', plan: 'Planla', not_urgent: 'Acil değil' }
  } : {
    bekle: 'Checking…', hata: 'No response right now. Try again shortly.', urun: 'Enter a product name, for example OpenSSH.', surum: 'Enter a version number, for example 10.6.',
    yok: 'No recent record uses this product name. Write it as it appears in CVE records. This does not mean you are safe.',
    et: function (n) { return n === 1 ? '1 flaw affects this version.' : n + ' flaws affect this version.'; }, temiz: 'No recent flaw is confirmed to affect this version. This does not mean you are safe.',
    be: function (n) { return (n === 1 ? '1 record does' : n + ' records do') + ' not have enough data to tell.'; }, ilk: 'First unaffected version: ', fazla: function (n) { return 'Showing the ' + n + ' highest-priority records.'; }, ham: 'See the API response (JSON)',
    des: function (a, g, b) { return b ? a + ': vendor support ended' + (g ? ' on ' + g : '') + '. New patches may not come.' : a + ': vendor support ends on ' + g + '.'; },
    dsurum: 'Enter the full package version, for example 1:9.6p1-3ubuntu13.5.', dyok: function (a, g) { return a + ': we hold no notice for this package in ' + g + ', so we cannot tell whether it is patched. Make sure you wrote the source package name.'; },
    gun: function (n) { return (n === 1 ? '1 flaw needs' : n + ' flaws need') + ' an update.'; }, yama: function (n) { return (n === 1 ? '1 flaw is' : n + ' flaws are') + ' patched on yours.'; }, dbe: function (n) { return 'For ' + (n === 1 ? '1 record' : n + ' records') + ' we hold no notice from this distribution; could not tell.'; }, dbel: function (n) { return (n === 1 ? '1 record' : n + ' records') + ' could not be determined.'; },
    dtemiz: 'No pending update according to the notices we know. This does not mean you are safe.', dbil: 'This version does not look like a package from the archive you chose, or it is incomplete; it could not be compared.',
    enson: function (s, no) { return 'Newest security update we know of: ' + s + ' (' + no + ')'; }, kur: 'Update to ', pro: ', needs Ubuntu Pro',
    p: { now: 'Now', this_week: 'This week', plan: 'Plan', not_urgent: 'Not urgent' }
  };
  var GOSTER = 10;
  var sira = 0;
  function el(ad, metin, ust) { var e = document.createElement(ad); if (metin) e.textContent = metin; if (ust) ust.appendChild(e); return e; }
  function gun(s) { return s ? new Date(s + 'T00:00:00Z').toLocaleDateString(tr ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; }
  function yaz(metin) { o.textContent = ''; el('p', metin, o); }
  var d = f.elements.distro;
  f.hidden = false;
  // Dağıtım listesi veriden gelir; alınamazsa kutu yalnızca üretici sürümüyle çalışır.
  fetch('/api/v1/index.json').then(function (r) { return r.json(); }).then(function (v) {
    (v.distributions || []).forEach(function (x) { el('option', x.name, d).value = x.id; });
  }).catch(function () {});
  // Örnek değerler kullanıcı dokunmadıysa seçime uyar.
  d.addEventListener('change', function () {
    var p = f.elements.product, s = f.elements.version;
    if (d.value && p.value === 'OpenSSH' && s.value === '10.6') { p.value = 'openssh'; s.value = d.value === 'ubuntu-24.04' ? '1:9.6p1-3ubuntu13.5' : ''; }
    else if (!d.value && p.value === 'openssh') { p.value = 'OpenSSH'; s.value = '10.6'; }
    s.placeholder = d.value ? '1:9.6p1-3ubuntu13.5' : '';
  });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var no = ++sira;
    var q = '/api/v1/check?product=' + encodeURIComponent(f.elements.product.value.trim()) + '&version=' + encodeURIComponent(f.elements.version.value.trim()) + (d.value ? '&distro=' + encodeURIComponent(d.value) : '');
    yaz(M.bekle);
    fetch(q).then(function (r) { return r.json(); }).then(function (v) {
      if (no !== sira) return;
      if (v.error) { yaz(v.error.code === 'invalid_product' ? M.urun : v.error.code === 'invalid_version' ? (d.value ? M.dsurum : M.surum) : M.hata); return; }
      o.textContent = '';
      var g = v.distribution, y = g && g.latest_security_update;
      var bas = g
        ? (!g.package_found ? M.dyok(v.product, g.name) : v.counts.affected ? M.gun(v.counts.affected) : y.status === 'unknown' ? M.dbil : M.dtemiz)
        : (!v.product_found ? M.yok : v.counts.affected ? M.et(v.counts.affected) : M.temiz);
      el('strong', bas, el('p', '', o));
      if (y) el('p', M.enson(y.version, y.advisory + (y.requires_ubuntu_pro ? M.pro : '')), o);
      if (v.counts.patched) el('p', M.yama(v.counts.patched), o);
      if (v.support) el('p', M.des(g ? g.name : v.product + ' ' + v.version, gun(v.support.end_date), v.support.ended), o);
      if (v.counts.unknown) el('p', (!g ? M.be : y && y.status === 'unknown' ? M.dbel : M.dbe)(v.counts.unknown), o);
      var l = v.affected.slice(0, GOSTER);
      if (v.counts.affected > l.length) el('p', M.fazla(l.length), o);
      if (l.length) {
        var u = el('ul', '', o);
        l.forEach(function (k) {
          var s = el('li', '', u);
          var a = el('a', k.id, s);
          // Listemizden eski kayıtta başlık ve öncelik yoktur; bağlantı CVE.org'a gider.
          a.href = k.title ? '/#' + encodeURIComponent(k.id) : 'https://www.cve.org/CVERecord?id=' + encodeURIComponent(k.id);
          s.appendChild(document.createTextNode((k.priority ? ' · ' + (M.p[k.priority] || k.priority) : '') + (k.cvss === null ? '' : ' · CVSS ' + k.cvss.toFixed(1).replace('.', tr ? ',' : '.'))));
          if (k.title) el('div', k.title, s).lang = 'en';
          if (k.fixed_package_version) el('div', M.kur + k.fixed_package_version + ' (' + k.advisory + (k.requires_ubuntu_pro ? M.pro : '') + ')', s);
          if (k.first_unaffected_version) el('div', M.ilk + k.first_unaffected_version, s);
        });
      }
      el('a', M.ham, el('p', '', o)).href = q;
    }).catch(function () { if (no === sira) yaz(M.hata); });
  });
})();
