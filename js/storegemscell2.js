// Penyimpanan data di Supabase (database bersama).
// Password kasir TIDAK ada di sini: dicek oleh server lewat fungsi database.
(function () {
  const C = window.GEMS_CONFIG;
  const SESSION = 'gemscell_cashier_pw';

  async function rpc(fn, args) {
    let res;
    try {
      res = await fetch(C.supabaseUrl + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(args || {})
      });
    } catch (e) {
      throw new Error('Tidak bisa terhubung ke server.');
    }
    if (!res.ok) {
      let msg = 'Gagal (' + res.status + ')';
      try { const j = await res.json(); if (j && j.message) msg = j.message; } catch (e) {}
      throw new Error(msg);
    }
    return res.json();
  }

  const pw = () => { try { return sessionStorage.getItem(SESSION) || ''; } catch (e) { return ''; } };

  window.Store = {
    // ---- pelanggan ----
    find(phone) { return rpc('get_member', { p_phone: phone }); },
    async register(name, phone) {
      const r = await rpc('register_member', { p_name: name, p_phone: phone });
      return r && r.error ? { error: r.error } : { member: r };
    },
    // ---- kasir ----
    async login(password) {
      const ok = await rpc('cashier_check', { pw: password });
      if (ok === true) { try { sessionStorage.setItem(SESSION, password); } catch (e) {} }
      return ok === true;
    },
    isCashier() { return !!pw(); },
    logout() { try { sessionStorage.removeItem(SESSION); } catch (e) {} },
    list() { return rpc('cashier_list', { pw: pw() }); },
    history(id) { return rpc('cashier_history', { pw: pw(), p_id: id }); },
    addStamp(id) { return rpc('cashier_add_stamp', { pw: pw(), p_id: id }); },
    removeStamp(id) { return rpc('cashier_remove_stamp', { pw: pw(), p_id: id }); },
    deleteMember(id) { return rpc('cashier_delete_member', { pw: pw(), p_id: id }); },
    clearHistory(id) { return rpc('cashier_clear_history', { pw: pw(), p_id: id }); },
    claim(id, key) { return rpc('cashier_claim', { pw: pw(), p_id: id, p_key: key }); }
  };
})();
