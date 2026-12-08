// Penyimpanan data (localStorage). Ganti dengan backend jika ingin sinkron antar perangkat.
(function () {
  const KEY = 'gemscell_members_v1';
  const SESSION = 'gemscell_cashier_session';

  const seed = [
    { id: 1, name: 'Andi Pratama', phone: '0812-3456-7890', stamps: 3, claimed: { bonus5: false, bonus10: false }, history: [] },
    { id: 2, name: 'Budi Santoso', phone: '0878-1234-5678', stamps: 4, claimed: { bonus5: false, bonus10: false }, history: [] },
    { id: 3, name: 'Siti Rahma', phone: '0857-1234-5678', stamps: 5, claimed: { bonus5: false, bonus10: false }, history: [] }
  ];

  const digits = (s) => String(s).replace(/\D/g, '');
  const load = () => {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(d)) return d; } catch (e) {}
    save(seed); return JSON.parse(JSON.stringify(seed));
  };
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }

  const Store = {
    all() { return load().sort((a, b) => a.name.localeCompare(b.name)); },
    find(phone) { const p = digits(phone); return load().find((m) => digits(m.phone) === p) || null; },
    get(id) { return load().find((m) => m.id === id) || null; },
    register(name, phone) {
      const list = load();
      if (list.some((m) => digits(m.phone) === digits(phone))) return { error: 'Nomor sudah terdaftar.' };
      const m = { id: Date.now(), name: name.trim(), phone: phone.trim(), stamps: 0, claimed: { bonus5: false, bonus10: false }, history: [] };
      list.push(m); save(list); return { member: m };
    },
    log(m, action, type) { m.history.unshift({ t: Date.now(), action, type, stamps: m.stamps }); },
    addStamp(id) {
      const list = load(); const m = list.find((x) => x.id === id);
      if (!m || m.stamps >= window.GEMS_CONFIG.maxStamps) return m;
      m.stamps++; this.log(m, 'Stamp ditambahkan', 'stamp');
      if (m.stamps === window.GEMS_CONFIG.maxStamps && m.claimed.bonus10) { /* kartu selesai */ }
      save(list); return m;
    },
    removeStamp(id) {
      const list = load(); const m = list.find((x) => x.id === id);
      if (!m || m.stamps <= 0) return m;
      m.stamps--; this.log(m, 'Stamp dihapus', 'del');
      if (m.stamps < 5) m.claimed.bonus5 = false;
      if (m.stamps < 10) m.claimed.bonus10 = false;
      save(list); return m;
    },
    claim(id, key) {
      const list = load(); const m = list.find((x) => x.id === id);
      if (!m) return m;
      const r = window.GEMS_CONFIG.rewards.find((x) => x.key === key);
      if (!r || m.stamps < r.at || m.claimed[key]) return m;
      m.claimed[key] = true;
      this.log(m, key === 'bonus5' ? 'Bonus 5k diambil' : 'Bonus 10k diambil', 'bonus');
      save(list); return m;
    },
    login(pw) { if (pw === window.GEMS_CONFIG.cashierPassword) { sessionStorage.setItem(SESSION, '1'); return true; } return false; },
    isCashier() { return sessionStorage.getItem(SESSION) === '1'; },
    logout() { sessionStorage.removeItem(SESSION); }
  };
  window.Store = Store;
})();
