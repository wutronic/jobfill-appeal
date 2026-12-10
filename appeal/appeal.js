/* JobFill appeal page: a company asks for its "Suspicious" label to be reviewed.
 * Calls one function on the shared list (submit_appeal) with the public key. It can't read anything back
 * except "received". Sends 10 seconds after you press Send, so Undo really undoes it.
 */
(function () {
  'use strict';
  const $ = (s) => document.getElementById(s);
  const cfg = self.JOBFILL_SHARED || {};
  const ready = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url || '') && /^[A-Za-z0-9._-]{20,}$/.test(cfg.anonKey || '');
  const form = $('form'), err = $('error');

  const q = new URLSearchParams(location.search).get('company') || '';
  $('company').value = q.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100);
  $('message').addEventListener('input', () => { $('count').textContent = $('message').value.length; });

  const show = (t) => { err.textContent = t; err.hidden = !t; };
  function check() {
    const c = $('company').value.trim(), e = $('email').value.trim(), m = $('message').value.trim();
    if (c.length < 2) return 'Enter the company name.';
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e)) return 'Enter an email address we can reply to.';
    if (m.length < 10) return 'Tell us a little more (at least 10 characters).';
    if (m.length > 2000) return 'Keep it under 2000 characters.';
    if (!$('confirm').checked) return 'Tick the box to confirm you represent the company.';
    return '';
  }

  async function send(body) {
    const headers = { apikey: cfg.anonKey, 'Content-Type': 'application/json' };
    if (/^eyJ/.test(cfg.anonKey)) headers.Authorization = 'Bearer ' + cfg.anonKey; // older-style anon keys also go here
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 15000);
    try {
      const res = await fetch(cfg.url + '/rest/v1/rpc/submit_appeal', { method: 'POST', headers, body: JSON.stringify(body),
        credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: ctl.signal });
      let data = null;
      try { data = await res.json(); } catch (e) {}
      if (!res.ok) return { ok: false, code: data && data.code, message: data && data.message };
      return data || { ok: false };
    } catch (e) { return { ok: false, code: 'network' }; } finally { clearTimeout(t); }
  }

  function done(text, ok) {
    $('pending').hidden = true;
    const d = $('done');
    d.textContent = text;
    d.className = 'done' + (ok ? ' ok' : '');
    d.hidden = false;
  }

  let timer = null, tick = null;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const problem = ready() ? check() : 'Requests can’t be sent from this copy of the page yet.';
    show(problem);
    if (problem) return;
    const body = { p_company: $('company').value.trim(), p_email: $('email').value.trim(), p_message: $('message').value.trim() };
    form.hidden = true;
    $('pending').hidden = false;
    let left = 10;
    $('left').textContent = left;
    const bar = $('pending').querySelector('.bar');
    bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    tick = setInterval(() => { left--; if (left > 0) $('left').textContent = left; }, 1000);
    timer = setTimeout(async () => {
      clearInterval(tick);
      $('undo').disabled = true;
      const r = await send(body);
      if (r.ok) done(r.duplicate ? 'We already have your request for ' + body.p_company + '. We’ll reply by email.' : 'Received. Your request for ' + body.p_company + ' is now under review. We’ll reply by email.', true);
      else if (r.reason === 'not_reported') done('No JobFill user has flagged “' + body.p_company + '”. Check the spelling: it must match the name on its LinkedIn jobs.', false);
      else if (r.code === '54000') done('Too many requests from this network today. Please try again tomorrow.', false);
      else if (r.code === '22023') { form.hidden = false; $('pending').hidden = true; $('undo').disabled = false; show(r.message ? r.message.charAt(0).toUpperCase() + r.message.slice(1) + '.' : 'Check the form and try again.'); }
      else done('Couldn’t send it. Check your connection and try again.', false);
    }, 10000);
  });
  $('undo').addEventListener('click', () => {
    clearTimeout(timer); clearInterval(tick);
    $('pending').hidden = true;
    form.hidden = false;
    show('');
  });
})();
