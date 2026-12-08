(function () {
  const C = window.GEMS_CONFIG, S = window.Store;
  const $ = (id) => document.getElementById(id);
  const PLAY = '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  let selectedId = null, homeMember = null;

  $('wa-link').textContent = C.whatsappCashier;
  $('wa-link').href = 'https://wa.me/' + C.whatsappCashier.replace(/\D/g, '');

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtTime = (t) => {
    const d = new Date(t), mo = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    return String(d.getDate()).padStart(2, '0') + ' ' + mo[d.getMonth()] + ', ' + String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
  };

  // ---------- Kartu ----------
  function cardHTML(m) {
    const n = m ? m.stamps : 0;
    const cell = (i) => {
      if (m && i <= n) return '<div class="stamp filled">' + PLAY + '</div>';
      return '<div class="stamp">' + i + '</div>';
    };
    const reward = (r) => {
      const cls = 'stamp reward' + (m && n >= r.at ? ' done' : '') + (m && m.claimed[r.key] ? ' claimed' : '');
      return '<div class="' + cls + '">' + r.label.replace('Free Top Up ', 'Free<br>Top Up<br>') + '</div>';
    };
    let cells = '';
    for (let i = 1; i <= 4; i++) cells += cell(i);
    cells += reward(C.rewards[0]);
    for (let i = 6; i <= 9; i++) cells += cell(i);
    cells += reward(C.rewards[1]);
    const done = m ? Number(m.claimed.bonus10) : 0;
    return '<div class="card">' +
      '<div class="card-head"><div><div class="card-brand">' + PLAY.replace('<svg', '<svg class="ico-play"') + 'GemsCell</div>' +
      '<div class="card-sub">LOYALTY CARD</div><div class="card-tag">Kumpulkan 10 stampel &amp; dapatkan bonus!</div></div>' +
      '<div class="card-badge">' + PLAY.replace('<svg', '<svg class="ico-play"') + '</div></div>' +
      '<div class="grid">' + cells + '<span class="sep"></span></div>' +
      '<div class="card-foot"><div><div class="owner-label">PEMILIK KARTU</div><div class="owner">' + (m ? esc(m.name) : '—') + '</div></div>' +
      '<div class="count"><b>' + n + '/' + C.maxStamps + '</b><small>KARTU SELESAI: ' + done + '</small></div></div>' +
      '<div class="bar"><i style="width:' + (n / C.maxStamps * 100) + '%"></i></div></div>';
  }

  // ---------- Router ----------
  function route() {
    const h = location.hash || '#/';
    ['view-home', 'view-login', 'view-cashier'].forEach((v) => $(v).classList.add('hidden'));
    if (h.startsWith('#/kasir')) {
      if (S.isCashier()) { $('view-cashier').classList.remove('hidden'); renderCashier(); }
      else $('view-login').classList.remove('hidden');
    } else {
      $('view-home').classList.remove('hidden'); renderHome();
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // ---------- Beranda ----------
  function renderHome() {
    $('home-card').innerHTML = cardHTML(homeMember);
  }
  $('check-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const m = S.find($('phone-input').value);
    const msg = $('home-msg');
    if (m) {
      homeMember = m; msg.className = 'msg ok';
      msg.textContent = 'Halo ' + m.name + '! Kamu punya ' + m.stamps + ' stamp.';
    } else {
      homeMember = null; msg.className = 'msg';
      msg.textContent = 'Nomor belum terdaftar. Silakan daftar member.';
    }
    renderHome();
  });
  $('open-register').onclick = () => { $('reg-err').classList.add('hidden'); $('modal').classList.remove('hidden'); $('reg-name').focus(); };
  $('reg-cancel').onclick = () => $('modal').classList.add('hidden');
  $('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const r = S.register($('reg-name').value, $('reg-phone').value);
    if (r.error) { $('reg-err').textContent = r.error; $('reg-err').classList.remove('hidden'); return; }
    homeMember = r.member; $('phone-input').value = r.member.phone;
    $('home-msg').className = 'msg ok'; $('home-msg').textContent = 'Berhasil daftar, ' + r.member.name + '!';
    $('modal').classList.add('hidden'); $('register-form').reset(); renderHome();
  });

  // ---------- Login ----------
  $('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (S.login($('pw-input').value)) { $('pw-input').value = ''; $('login-err').classList.add('hidden'); route(); }
    else $('login-err').classList.remove('hidden');
  });
  $('logout').onclick = () => { S.logout(); selectedId = null; location.hash = '#/'; route(); };

  // ---------- Kasir ----------
  function renderCashier() {
    const q = $('search').value.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    const list = S.all().filter((m) => !q || m.name.toLowerCase().includes(q) || (qd && m.phone.replace(/\D/g, '').includes(qd)));
    $('member-count').textContent = list.length + ' MEMBER';
    $('member-list').innerHTML = list.map((m) =>
      '<button class="member' + (m.id === selectedId ? ' active' : '') + '" data-id="' + m.id + '"><div><div class="n">' + esc(m.name) + '</div><div class="p">' + esc(m.phone) + '</div></div>' +
      '<div class="s">' + (m.stamps >= 5 && !m.claimed.bonus5 ? '🎁 ' : '') + m.stamps + '/' + C.maxStamps + '</div></button>').join('');
    const m = selectedId ? S.get(selectedId) : null;
    $('cashier-card').innerHTML = m ? cardHTML(m) : '';
    $('actions').classList.toggle('hidden', !m);
    $('history').classList.toggle('hidden', !m);
    if (m) {
      $('btn-add').disabled = m.stamps >= C.maxStamps;
      $('btn-del').disabled = m.stamps <= 0;
      const b5 = $('btn-5k'), b10 = $('btn-10k');
      b5.disabled = !(m.stamps >= 5 && !m.claimed.bonus5);
      b10.disabled = !(m.stamps >= 10 && !m.claimed.bonus10);
      b5.lastChild.textContent = m.claimed.bonus5 ? '5k Diambil' : 'Ambil Bonus 5k';
      b10.lastChild.textContent = m.claimed.bonus10 ? 'Bonus 10k Diambil' : 'Ambil Bonus 10k';
      $('history-title').textContent = 'Riwayat · ' + m.name;
      const f = $('history-filter').value;
      $('history-body').innerHTML = m.history.filter((h) => f === 'all' || h.type === f || (f === 'stamp' && h.type === 'del')).map((h) =>
        '<tr><td class="t">' + fmtTime(h.t) + '</td><td class="' + (h.type === 'del' ? 'a-del' : h.type === 'bonus' ? 'a-bonus' : '') + '">' + h.action + '</td><td class="s">' + h.stamps + '/' + C.maxStamps + '</td></tr>').join('') ||
        '<tr><td colspan="3" class="t">Belum ada riwayat.</td></tr>';
    }
  }
  $('member-list').addEventListener('click', (e) => {
    const b = e.target.closest('.member'); if (!b) return;
    selectedId = Number(b.dataset.id); renderCashier();
  });
  $('search').addEventListener('input', renderCashier);
  $('history-filter').addEventListener('change', renderCashier);
  $('btn-add').onclick = () => { S.addStamp(selectedId); renderCashier(); };
  $('btn-del').onclick = () => { S.removeStamp(selectedId); renderCashier(); };
  $('btn-5k').onclick = () => { S.claim(selectedId, 'bonus5'); renderCashier(); };
  $('btn-10k').onclick = () => { S.claim(selectedId, 'bonus10'); renderCashier(); };

  route();
})();
