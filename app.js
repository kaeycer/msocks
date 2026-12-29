/* MSocks shop logic. Settings live in config.js; products can come from a Google Sheet. */
(async function () {
  const C = window.MSOCKS, $ = id => document.getElementById(id);
  let P = C.products || [];
  const R = n => 'R' + (n % 1 ? n.toFixed(2) : n);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wa = t => 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(t);
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DEALS = C.deals || [];
  const dealFor = g => DEALS.find(d => d.group === g);
  const PLACES = C.pickupPlaces || [];

  /* ---------- products from the Google Sheet ---------- */
  function parseCSV(text) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += ch }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = '' }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = '' }
      else f += ch
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row) }
    return rows.filter(r => r.some(x => x.trim() !== ''))
  }
  async function loadSheet() {
    if (!C.sheetCsvUrl) return;
    try {
      const url = C.sheetCsvUrl + (C.sheetCsvUrl.includes('?') ? '&' : '?') + 't=' + Date.now();
      const res = await fetch(url, { cache: 'no-store' }); if (!res.ok) throw new Error(res.status);
      const rows = parseCSV(await res.text()); const head = rows.shift().map(h => h.trim().toLowerCase());
      const col = k => head.indexOf(k);
      const list = rows.map(r => {
        const g = k => (col(k) >= 0 ? (r[col(k)] || '').trim() : '');
        return { id: g('id'), name: g('name'), note: g('note'), price: Number(g('price')), group: g('group').toLowerCase(), cat: (g('category') || g('cat') || g('group')).toLowerCase(), style: g('style').toLowerCase() || 'crew', stock: Math.max(0, parseInt(g('stock'), 10) || 0), colour: g('colour') || g('color') || '#141210', tag: g('tag'), sizes: g('sizes'), image: g('image_url') }
      })
        .filter(p => p.id && p.name && p.price > 0);
      if (list.length) P = list;
    } catch (e) { console.warn('MSocks: could not read the stock sheet, using config.js products instead.', e) }
  }
  await loadSheet();

  let cart = {}, how = null, located = null, filter = 'all';
  try { cart = JSON.parse(localStorage.getItem('msocks-cart') || '{}') } catch (e) { cart = {} }
  const save = () => { try { localStorage.setItem('msocks-cart', JSON.stringify(cart)) } catch (e) { } };
  function parseSizes(v) { if (Array.isArray(v)) return v; if (!v) return []; return String(v).split(',').map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^(.*?)\s*:\s*(\d+)$/); return m ? { label: m[1].trim(), stock: +m[2] } : { label: x, stock: null } }) }
  P.forEach(p => { p.sizes = parseSizes(p.sizes); if (p.sizes.length && p.sizes.every(z => z.stock != null)) p.stock = p.sizes.reduce((a, z) => a + z.stock, 0) });
  const SEP = '::', keyId = k => k.split(SEP)[0], keySize = k => k.includes(SEP) ? k.split(SEP).slice(1).join(SEP) : '', mkKey = (id, size) => size ? id + SEP + size : id;
  const byId = id => P.find(p => p.id === id);
  const inCartFor = id => Object.keys(cart).filter(k => keyId(k) === id).reduce((a, k) => a + cart[k], 0);
  function capFor(k) {
    const p = byId(keyId(k)); if (!p) return 0; const sz = keySize(k), z = p.sizes.find(x => x.label === sz);
    if (z && z.stock != null) return z.stock; return p.stock - (inCartFor(p.id) - (cart[k] || 0))
  }
  for (const k in cart) { const p = byId(keyId(k)); if (!p || p.stock <= 0 || (p.sizes.length && !p.sizes.some(z => z.label === keySize(k))) || (!p.sizes.length && keySize(k))) delete cart[k]; else cart[k] = Math.min(cart[k], Math.max(0, capFor(k))); if (!cart[k]) delete cart[k] }

  /* ---------- sock drawings ---------- */
  const DARK = c => { const h = String(c).replace('#', ''); if (h.length < 6) return true; const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1000 < 150 };
  const art = p => p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" style="width:100%;height:100%;object-fit:contain">` : sock(p);
  function sock(p) {
    const col = p.colour, a = DARK(col) ? '#FF6B1A' : '#141210', st = p.style || 'crew';
    const top = { crew: 0, thick: 0, work: 0, kids: 30, ankle: 96, noshow: 150 }[st] ?? 0;
    const leg = `M45 ${top}H135V160L190 196Q218 222 196 252Q176 278 136 266L52 236Q22 224 30 190L45 160Z`;
    let x = '';
    if (st !== 'noshow') x += `<rect x="48" y="${top + 14}" width="84" height="10" rx="2" fill="${a}"/><rect x="48" y="${top + 32}" width="84" height="10" rx="2" fill="${a}"/>`;
    else x += `<path d="M45 150Q90 172 135 150" fill="none" stroke="${a}" stroke-width="7"/>`;
    if (st === 'thick' || st === 'work') for (let i = 62; i <= 120; i += 14)x += `<path d="M${i} ${top + 52}V150" stroke="${a}" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>`;
    if (st === 'kids') [[70, 90], [108, 112], [78, 140], [115, 170], [150, 224]].forEach(([cx, cy]) => x += `<circle cx="${cx}" cy="${cy}" r="7" fill="${a}"/>`);
    const heel = st === 'work' ? `<path d="M30 190Q22 224 52 236L70 242Q58 205 74 170Z" fill="${a}"/>` : '';
    return `<svg viewBox="0 0 220 285" aria-hidden="true"><g transform="translate(4 4)"><path d="${leg}" fill="${col}" stroke="#141210" stroke-width="6" stroke-linejoin="round"/>${x}${heel}<path d="M150 252Q176 262 196 252Q214 230 196 206Z" fill="${a}" stroke="#141210" stroke-width="4"/></g></svg>`
  }

  /* ---------- pricing with every deal ---------- */
  function priceOf(c) {
    const lines = []; let full = 0; const groups = {};
    for (const k in c) {
      const p = byId(keyId(k)); if (!p || !c[k]) continue; lines.push({ p, q: c[k], size: keySize(k), key: k }); full += p.price * c[k];
      const g = groups[p.group] || (groups[p.group] = { n: 0, unit: p.price }); g.n += c[k]; g.unit = Math.min(g.unit, p.price)
    }
    const applied = []; let dealSave = 0;
    for (const d of DEALS) {
      const g = groups[d.group]; if (!g) continue; const sets = Math.floor(g.n / d.qty), save = Math.max(0, sets * (d.qty * g.unit - d.price));
      applied.push({ d, n: g.n, unit: g.unit, sets, save, rem: g.n % d.qty }); dealSave += save
    }
    return { lines, full, sub: full - dealSave, dealSave, applied, pairs: lines.reduce((s, l) => s + l.q, 0) }
  }
  const price = () => priceOf(cart);
  const fee = sub => how === 'delivery' ? (sub >= C.freeDeliveryFrom ? 0 : C.deliveryFee) : 0;

  /* ---------- pickup slots ---------- */
  const fmt = d => d.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });
  const slotDays = s => s.days || [s.day];
  const slotText = pl => pl.slots.map(s => { const d = slotDays(s); const names = d.length === 6 && !d.includes(0) ? 'Monday to Saturday' : d.length === 7 ? 'Every day' : d.map(x => DAYS[x]).join(', '); return `${names} ${s.from} to ${s.to}` });
  function upcoming(pl) {
    const out = [], now = new Date();
    for (let i = 0; i < 8; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      for (const s of pl.slots) { if (!slotDays(s).includes(d.getDay())) continue; const [h, m] = s.to.split(':').map(Number); const end = new Date(d); end.setHours(h, m, 0, 0); if (end > now) out.push({ d, s }) }
    }
    return out.sort((a, b) => a.d - b.d)
  }
  const holdUntil = x => { const e = new Date(x.d); e.setDate(e.getDate() + C.holdDays); return e };

  /* ---------- static content ---------- */
  const d0 = DEALS[0], d1 = DEALS[1];
  if (d0) { $('stkQty').textContent = d0.qty + ' for'; $('stkPrice').textContent = 'R' + d0.price; $('stkSub').textContent = d1 ? `light · ${d1.qty} thick R${d1.price}` : 'light pairs' }
  const tickItems = [...DEALS.map(d => `${d.qty} ${d.group} pairs for R${d.price}`), `Delivery within ${C.deliveryRadiusKm} km`, ...PLACES.map(p => p.name), 'Order on WhatsApp'];
  $('tick').innerHTML = tickItems.map(t => `<span><i>●</i> ${esc(t)}</span>`).join('').repeat(2);
  $('heroArt').innerHTML = `<div style="display:flex;gap:6%;justify-content:center;transform:rotate(-6deg)">${P.filter(p => p.stock > 0).slice(0, 3).map((p, i) => `<div style="width:30%;transform:translateY(${i === 1 ? -24 : 0}px)">${art(p)}</div>`).join('')}</div>`;
  $('waTop').href = wa('Hi MSocks, I would like to order socks.');
  const ws = $('wholesaleSec'); if (ws) { ws.hidden = !C.wholesale; $('wholesaleBtn').href = wa('Hi MSocks, I would like wholesale prices. I need about ___ pairs of: ___') }
  $('shareBtn').href = 'https://wa.me/?text=' + encodeURIComponent(`Socks from R10 a pair${d0 ? `, ${d0.qty} for R${d0.price}` : ''} at MSocks. Order here: ` + location.origin);
  const ICON = {
    delivery: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#FFF6E8" stroke="#141210" stroke-width="3" stroke-dasharray="6 6"/><circle cx="50" cy="50" r="28" fill="#FF6B1A" opacity=".25"/><path d="M50 30c-7 0-12 5-12 12 0 9 12 22 12 22s12-13 12-22c0-7-5-12-12-12Z" fill="#141210"/><circle cx="50" cy="42" r="4.5" fill="#FF6B1A"/></svg>',
    home: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 48 50 18l36 30v38H14Z" fill="#FFF6E8" stroke="#141210" stroke-width="3" stroke-linejoin="round"/><rect x="40" y="58" width="20" height="28" fill="#FF6B1A" stroke="#141210" stroke-width="3"/><rect x="22" y="54" width="12" height="12" fill="#141210"/><rect x="66" y="54" width="12" height="12" fill="#141210"/></svg>',
    mall: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="30" width="84" height="58" rx="6" fill="#FFF6E8" stroke="#141210" stroke-width="3"/><path d="M4 34 50 10l46 24" fill="none" stroke="#141210" stroke-width="3" stroke-linejoin="round"/><rect x="38" y="58" width="24" height="30" fill="#FF6B1A" stroke="#141210" stroke-width="3"/><rect x="16" y="42" width="16" height="12" fill="#141210"/><rect x="68" y="42" width="16" height="12" fill="#141210"/></svg>'
  };
  $('ways').innerHTML = `<div class="way">${ICON.delivery}<div><h3>Delivered to your door</h3><p>Within ${C.deliveryRadiusKm} km of us. ${R(C.deliveryFee)}, or free on orders of ${R(C.freeDeliveryFrom)} and more.</p></div></div>` +
    PLACES.map(pl => `<div class="way">${ICON[pl.id] || ICON.mall}<div><h3>${esc(pl.name)}</h3><p>Free. We keep your order for ${C.holdDays} days.</p><address>${esc(pl.address)}</address><div class="slots">${slotText(pl).map(t => `<span>${esc(t)}</span>`).join('')}</div></div></div>`).join('');
  $('howOpts').innerHTML = `<label class="opt"><input type="radio" name="how" value="delivery"><div><b>Delivery</b><span>Within ${C.deliveryRadiusKm} km. ${R(C.deliveryFee)}, free from ${R(C.freeDeliveryFrom)}.</span></div></label>` +
    PLACES.map(pl => `<label class="opt"><input type="radio" name="how" value="${esc(pl.id)}"><div><b>${esc(pl.name)}</b><span>${esc(slotText(pl).join(' · '))}. Free.</span></div></label>`).join('');
  $('footPay').textContent = C.payment; $('payNote').textContent = C.payment + ' WhatsApp opens with your order written out. Just press send.';
  const FAQ = [
    ['How do the deals work?', DEALS.map(d => `Any ${d.qty} ${d.group} pairs cost R${d.price}.`).join(' ') + ' Mix and match within each group. Your order adds the deals by itself, so you always get the best price.'],
    ['How do I pay?', C.payment],
    ['Do you deliver to me?', `We deliver within ${C.deliveryRadiusKm} km. In your order, tap "Check if we deliver to you" and your phone tells us how far you are.`],
    ['Where and when can I collect?', PLACES.map(pl => `${pl.address}: ${slotText(pl).join(' and ')}.`).join(' ') + ` We keep your order for ${C.holdDays} days after the time you choose. After that it's cancelled.`]];
  if (C.wholesale) FAQ.push(['Can I buy in bulk to resell?', 'Yes. Tap "Ask for wholesale prices" and tell us how many pairs you need.']);
  /* FAQ is written in index.html so search engines and AI tools can read it without JavaScript. */

  /* ---------- filters + grid ---------- */
  const catLabel = { light: 'Light', thick: 'Thick & warm', kids: 'Kids' };
  const CATS = [['all', 'All socks'], ...['light', 'thick', 'kids'].filter(k => P.some(p => p.cat === k || p.group === k)).map(k => { const d = dealFor(k); return [k, catLabel[k] + (d ? ` · ${d.label}` : '')] })];
  $('chips').innerHTML = CATS.map(([k, l]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${k === filter}">${esc(l)}</button>`).join('');
  $('chips').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; $('chips').querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.f === filter)); renderGrid() };
  function renderGrid() {
    const list = P.filter(p => filter === 'all' || p.cat === filter || p.group === filter);
    $('grid').innerHTML = list.map(p => {
      const q = p.sizes.length ? inCartFor(p.id) : (cart[p.id] || 0), out = p.stock <= 0, d = dealFor(p.group);
      const st = out ? '<span class="stock out">Sold out</span>' : p.stock <= 5 ? `<span class="stock low">Only ${p.stock} left</span>` : '<span class="stock in">In stock</span>';
      const sized = !out && p.sizes.length ? `<label class="szl">Size<select class="sz" id="sz-${esc(p.id)}"><option value="">Choose size</option>${p.sizes.map(z => { const left = z.stock == null ? null : z.stock - (cart[mkKey(p.id, z.label)] || 0); return `<option value="${esc(z.label)}" ${left === 0 ? 'disabled' : ''}>${esc(z.label)}${z.stock === 0 ? ' (sold out)' : left != null && left <= 3 && left > 0 ? ` (${left} left)` : ''}</option>` }).join('')}</select></label><button class="add" type="button" data-add="${esc(p.id)}">Add to order</button><p class="szerr" id="sze-${esc(p.id)}" aria-live="polite"></p>${q ? `<p class="szin">In your order: ${Object.keys(cart).filter(k => keyId(k) === p.id).map(k => `${esc(keySize(k))} ×${cart[k]}`).join(', ')}</p>` : ''}` : '';
      const ctl = sized ? sized : out ? '<button class="add" type="button" disabled>Sold out</button>' : q ? `<div class="qty"><button type="button" data-dec="${esc(p.id)}" aria-label="One less ${esc(p.name)}">−</button><output aria-label="${q} in your order">${q}</output><button type="button" data-inc="${esc(p.id)}" aria-label="One more ${esc(p.name)}" ${q >= p.stock ? 'disabled' : ''}>+</button></div>` : `<button class="add" type="button" data-inc="${esc(p.id)}">Add to order</button>`;
      return `<article class="card${out ? ' out' : ''}">${p.tag && !out ? `<span class="tag">${esc(p.tag)}</span>` : ''}<div class="pic" style="background-color:${DARK(p.colour) ? '#fff6e8' : '#ead9bb'}">${art(p)}</div><div class="body"><h3>${esc(p.name)}</h3>${d && !out ? `<span class="dealtag">${esc(d.label)}</span>` : ''}<p class="note">${esc(p.note)}</p><div class="row"><span class="price">${R(p.price)} <small>a pair</small></span>${st}</div>${ctl}</div></article>`
    }).join('') || '<p class="empty">Nothing here right now.</p>'
  }

  /* ---------- packs ---------- */
  const packAvail = pk => Object.entries(pk.items).every(([id, n]) => { const p = byId(id); return p && !p.sizes.length && p.stock - inCartFor(id) >= n });
  function renderPacks() {
    const packs = (C.packs || []).map((pk, i) => ({ pk, i })).filter(({ pk }) => Object.keys(pk.items).every(id => byId(id) && !byId(id).sizes.length));
    $('packs').hidden = !packs.length;
    $('packList').innerHTML = packs.map(({ pk, i }) => {
      const t = priceOf(pk.items), ok = packAvail(pk);
      return `<article class="pack"><div><h3>${esc(pk.name)}</h3><p>${esc(pk.note)}</p><p>${t.lines.map(l => `${l.q} ${esc(l.p.name.toLowerCase())}`).join(' + ')}</p></div><div class="pp"><b>${R(t.sub)}</b>${t.dealSave ? `<s>${R(t.full)}</s>` : ''}</div><button class="btn o" type="button" data-pack="${i}" ${ok ? '' : 'disabled'}>${ok ? `Add ${t.pairs} pairs to order` : 'Not enough stock'}</button></article>`
    }).join('')
  }
  $('packList').onclick = e => {
    const b = e.target.closest('[data-pack]'); if (!b || b.disabled) return; const pk = C.packs[+b.dataset.pack]; if (!packAvail(pk)) return;
    for (const [id, n] of Object.entries(pk.items)) cart[id] = (cart[id] || 0) + n; save(); renderAll(true)
  };

  /* ---------- cart ---------- */
  function change(k, d) { if (!byId(keyId(k))) return; const n = Math.max(0, Math.min((cart[k] || 0) + Math.max(0, capFor(k) - (cart[k] || 0)), (cart[k] || 0) + d)); if (n) cart[k] = n; else delete cart[k]; save(); renderAll(d > 0) }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-add]'); if (!a) return; const id = a.dataset.add, sel = $('sz-' + id), err = $('sze-' + id);
    if (!sel.value) { err.textContent = 'Choose a size first.'; sel.focus(); return }
    const k = mkKey(id, sel.value); if (capFor(k) - (cart[k] || 0) <= 0) { err.textContent = 'That size is sold out.'; return }
    err.textContent = ''; change(k, 1)
  });
  document.addEventListener('click', e => { const i = e.target.closest('[data-inc]'), d = e.target.closest('[data-dec]'); if (i && !i.disabled) change(i.dataset.inc, 1); if (d) change(d.dataset.dec, -1) });
  const openDeal = t => t.applied.find(a => a.rem > 0);
  function renderBar(bump) {
    const t = price(), c = $('count'); c.textContent = t.pairs;
    if (bump) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump') }
    $('bar').classList.toggle('show', t.pairs > 0);
    const od = openDeal(t);
    $('barSum').innerHTML = `${t.pairs} pair${t.pairs === 1 ? '' : 's'} · ${R(t.sub)}<small>${od ? `Add ${od.d.qty - od.rem} ${od.d.group} for ${od.d.label}` : t.dealSave ? `You're saving ${R(t.dealSave)}` : 'Ready to order'}</small>`
  }
  function renderCart() {
    const t = price();
    if (!t.pairs) { $('lines').innerHTML = '<p class="empty">Your order is empty. Add some socks first.</p>'; $('nudge').innerHTML = ''; $('totals').innerHTML = ''; $('checkout').hidden = true; return }
    $('checkout').hidden = false;
    $('lines').innerHTML = t.lines.map(({ p, q, size, key }) => `<div class="line"><div class="n">${esc(p.name)}${size ? ` · Size ${esc(size)}` : ''}<small>${R(p.price)} a pair</small></div><div class="mini"><button type="button" data-dec="${esc(key)}" aria-label="One less ${esc(p.name)}">−</button><b>${q}</b><button type="button" data-inc="${esc(key)}" aria-label="One more ${esc(p.name)}" ${q >= capFor(key) ? 'disabled' : ''}>+</button></div></div>`).join('');
    let nud = ''; const od = openDeal(t);
    if (od) {
      const need = od.d.qty - od.rem, extra = od.d.price - od.rem * od.unit, pick = P.find(p => p.group === od.d.group && !p.sizes.length && p.stock > (cart[p.id] || 0));
      if (extra > 0) nud = `Add ${need} more ${od.d.group} pair${need > 1 ? 's' : ''} for only ${R(extra)} more and get ${od.d.qty} for R${od.d.price}.` + (pick ? `<br><button class="btn" type="button" data-inc="${esc(pick.id)}">+ Add ${esc(pick.name)}</button>` : '')
    }
    if (!nud && how === 'delivery' && t.sub < C.freeDeliveryFrom) nud = `Add ${R(C.freeDeliveryFrom - t.sub)} more and your delivery is free.`;
    $('nudge').innerHTML = nud ? `<div class="nudge">${nud}</div>` : '';
    const f = fee(t.sub);
    $('totals').innerHTML = `<div><span>Socks (${t.pairs} pairs)</span><span>${R(t.full)}</span></div>` + t.applied.filter(a => a.save).map(a => `<div class="save"><span>${a.d.qty} ${a.d.group} for R${a.d.price} ×${a.sets}</span><span>−${R(a.save)}</span></div>`).join('') + (how === 'delivery' ? `<div><span>Delivery</span><span>${f ? R(f) : 'Free'}</span></div>` : '') + `<div class="grand"><span>Total</span><span>${R(t.sub + f)}</span></div>`
  }
  function renderAll(bump) { renderGrid(); renderPacks(); renderBar(bump); renderCart() }

  let lastFocus = null;
  function openCart() { lastFocus = document.activeElement; $('drawer').classList.add('open'); document.body.style.overflow = 'hidden'; renderCart(); $('closeCart').focus() }
  function closeCart() { $('drawer').classList.remove('open'); document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus() }
  $('openCart').onclick = openCart; $('barBtn').onclick = openCart; $('closeCart').onclick = closeCart; $('shade').onclick = closeCart;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('drawer').classList.contains('open')) closeCart() });

  /* ---------- delivery / pickup ---------- */
  let SL = [];
  function setPickup(id) {
    const pl = PLACES.find(p => p.id === id); if (!pl) return; SL = upcoming(pl);
    $('pickAddr').innerHTML = `<b>${esc(pl.name)}</b><br>${esc(pl.address)}`;
    $('slot').innerHTML = SL.length ? SL.map((x, i) => `<option value="${i}">${fmt(x.d)}, ${x.s.from} to ${x.s.to}</option>`).join('') : '<option value="">No pickup times this week. Message us.</option>';
    $('holdNote').textContent = holdText()
  }
  const holdText = () => { const x = SL[$('slot').value]; return x ? `We keep your socks for ${C.holdDays} days. If they're not collected by ${fmt(holdUntil(x))}, the order is cancelled.` : '' };
  $('slot').onchange = () => $('holdNote').textContent = holdText();
  $('howOpts').addEventListener('change', e => {
    const r = e.target.closest('input[name=how]'); if (!r) return; how = r.value;
    $('delBox').hidden = how !== 'delivery'; $('pickBox').hidden = how === 'delivery'; if (how !== 'delivery') setPickup(how); $('eHow').textContent = ''; renderCart()
  });
  function km(a, b) { const E = 6371, t = x => x * Math.PI / 180, dl = t(b.lat - a.lat), dg = t(b.lng - a.lng); const h = Math.sin(dl / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dg / 2) ** 2; return 2 * E * Math.asin(Math.sqrt(h)) }
  $('locBtn').onclick = () => {
    const m = $('locMsg');
    if (!navigator.geolocation) { m.innerHTML = '<p class="msg info">Your phone can\'t share its location here. Type your address below and we\'ll confirm on WhatsApp.</p>'; return }
    m.innerHTML = '<p class="msg info">Checking your location…</p>';
    navigator.geolocation.getCurrentPosition(pos => {
      const me = { lat: pos.coords.latitude, lng: pos.coords.longitude }, d = km(C.home, me); located = { ...me, d };
      if (d <= C.deliveryRadiusKm) m.innerHTML = `<p class="msg good">Good news: you're about ${d.toFixed(1)} km away. We deliver to you.</p>`;
      else {
        const far = PLACES.find(p => p.id === C.farPickup) || PLACES[0]; m.innerHTML = `<p class="msg bad">You're about ${d.toFixed(1)} km away, past our ${C.deliveryRadiusKm} km delivery area.${far ? ` We've switched you to ${esc(far.name)}, which is free.` : ''}</p>`;
        if (far) { const r = document.querySelector(`input[name=how][value="${far.id}"]`); if (r) r.click() }
      }
    }, () => { m.innerHTML = '<p class="msg info">We couldn\'t get your location. Type your address below and we\'ll confirm on WhatsApp whether we can deliver.</p>' }, { enableHighAccuracy: true, timeout: 10000 })
  };

  /* ---------- send ---------- */
  $('sendBtn').onclick = () => {
    const t = price(); let ok = true, first = null; const fail = (id, msg, el) => { $(id).textContent = msg; ok = false; first = first || el };
    ['eName', 'eHow', 'eAddr'].forEach(i => $(i).textContent = '');
    const name = $('name').value.trim(); if (!name) fail('eName', 'Please add your name.', $('name'));
    if (!how) fail('eHow', 'Choose delivery or pickup.', document.querySelector('input[name=how]'));
    const addr = $('addr').value.trim();
    if (how === 'delivery') { if (!addr) fail('eAddr', 'Please add your address so we can find you.', $('addr')); if (located && located.d > C.deliveryRadiusKm) fail('eHow', 'You\'re outside our delivery area. Please choose pickup.', null) }
    if (how && how !== 'delivery' && !SL[$('slot').value]) fail('eHow', 'No pickup times this week. Message us on WhatsApp.', null);
    if (!ok) { if (first) first.focus(); return }
    const ref = 'MS-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(), f = fee(t.sub);
    let m = `*New MSocks order* (${ref})\nName: ${name}\n\n*Socks*\n` + t.lines.map(({ p, q, size }) => `• ${q} × ${p.name}${size ? `, size ${size}` : ''} (${R(p.price)})`).join('\n');
    t.applied.filter(a => a.save).forEach(a => m += `\n${a.d.qty} ${a.d.group} for R${a.d.price} deal ×${a.sets}: −${R(a.save)}`);
    if (how === 'delivery') { m += `\nDelivery: ${f ? R(f) : 'Free'}\n\n*Deliver to*\n${addr}`; if (located) m += `\nLocation: https://maps.google.com/?q=${located.lat.toFixed(5)},${located.lng.toFixed(5)} (about ${located.d.toFixed(1)} km)` }
    else { const pl = PLACES.find(p => p.id === how), x = SL[$('slot').value]; m += `\n\n*${pl.name}*\n${pl.address}\n${fmt(x.d)}, ${x.s.from} to ${x.s.to}\nCollect by ${fmt(holdUntil(x))} or the order is cancelled.` }
    m += `\n\n*Total: ${R(t.sub + f)}*\n${C.payment}`;
    if (C.orderLogUrl) {
      const x = how === 'delivery' ? null : SL[$('slot').value];
      fetch(C.orderLogUrl, {
        method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({
          ref, name,
          items: t.lines.map(l => `${l.q} × ${l.p.name}${l.size ? ' size ' + l.size : ''}`).join(', '),
          how: x ? 'Pickup' : 'Delivery', where: x ? `${fmt(x.d)}, ${x.s.from} to ${x.s.to}` : addr,
          total: t.sub + f, collectBy: x ? fmt(holdUntil(x)) : ''
        })
      }).catch(() => { })
    }
    window.location.href = wa(m)
  };
  renderAll(false);
})();
