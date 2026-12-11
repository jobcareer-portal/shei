/* SHEI — Meta Pixel events: ViewContent, AddToCart, InitiateCheckout, Purchase.
   Product data is passed in by the site code (script.js); nothing product-specific is stored here. */
(function (w) {
  'use strict';
  var P = w.SheiPixel;
  if (!P || w.SheiTrack) return;
  var C = P.config, cur = C.currency || 'BDT', ctype = C.contentType || 'product', D = C.dedupe || {};

  var num = function (x) { x = +x; return isFinite(x) ? x : 0; };
  var qtyOf = function (x) { x = Math.round(num(x)); return x < 1 ? 1 : x; };
  var uniq = function (a) { return a.filter(function (v, i) { return v && a.indexOf(v) === i; }); };

  // lines: [{id, name, price, qty, cat, variant}] -> Meta parameters
  function pack(lines) {
    var ids = [], names = [], cats = [], contents = [], value = 0, items = 0;
    lines.forEach(function (l) {
      var q = qtyOf(l.qty), pr = num(l.price);
      ids.push(String(l.id)); names.push(String(l.name || '')); cats.push(String(l.cat || ''));
      contents.push({ id: String(l.id), quantity: q, item_price: pr });
      value += pr * q; items += q;
    });
    var o = { content_type: ctype, content_ids: ids, contents: contents, value: value, currency: cur, num_items: items };
    var nm = uniq(names).join(', ').slice(0, 250); if (nm) o.content_name = nm;
    var ct = uniq(cats).join(', ').slice(0, 250); if (ct) o.content_category = ct;
    if (lines.length === 1 && lines[0].variant) o.variant = String(lines[0].variant);
    return o;
  }
  var line = function (p, qty, variant) { return { id: p.id, name: p.name, price: p.price, qty: qty, cat: p.cat, variant: variant }; };

  // tiny storage helpers that survive blocked storage
  function sGet(store, k) { try { return w[store].getItem(k); } catch (e) { return null; } }
  function sSet(store, k, v) { try { w[store].setItem(k, v); } catch (e) {} }

  // ---- ViewContent: once per page view of a product ----
  var vcKey = '';
  function viewContent(p) {
    if (!P.evOn('ViewContent') || !p || p.id == null || P.excluded()) return false;
    var key = P.navId() + '|' + p.id;
    if (key === vcKey) return false;
    vcKey = key;
    var o = pack([line(p, 1)]); delete o.num_items;
    return P.send('ViewContent', o);
  }

  // ---- AddToCart: qty = units actually added to the cart ----
  var atcKey = '', atcAt = 0;
  function addToCart(p, qty, variant) {
    if (!P.evOn('AddToCart') || !p || p.id == null || !(qty >= 1)) return false;
    var key = p.id + '|' + (variant || ''), now = Date.now();
    if (key === atcKey && now - atcAt < (D.addToCartMs == null ? 400 : D.addToCartMs)) { P.log('skip duplicate AddToCart', key); return false; }
    atcKey = key; atcAt = now;
    var o = pack([line(p, qty, variant)]); delete o.num_items;
    return P.send('AddToCart', o);
  }

  // ---- InitiateCheckout: lines = [{p, qty, variant}] (product objects from the catalog) ----
  function initiateCheckout(lines) {
    if (!P.evOn('InitiateCheckout') || !lines || !lines.length) return false;
    var L = lines.filter(function (l) { return l && l.p; }).map(function (l) { return line(l.p, l.qty, l.variant); });
    if (!L.length) return false;
    var sig = L.map(function (l) { return l.id + ':' + (l.variant || '') + ':' + qtyOf(l.qty); }).sort().join(','),
        now = Date.now(), win = (D.initiateCheckoutMinutes == null ? 30 : D.initiateCheckoutMinutes) * 60000,
        prev = (sGet('sessionStorage', 'shei_px_ic') || '').split('@');
    if (prev[0] === sig && now - (+prev[1] || 0) < win) { P.log('skip duplicate InitiateCheckout'); return false; }
    sSet('sessionStorage', 'shei_px_ic', sig + '@' + now);
    return P.send('InitiateCheckout', pack(L));
  }

  // ---- Purchase: ONLY from a server-confirmed order. order = JSON returned by submit_order.php (+ optional cat per item) ----
  var memDone = {}, PK = 'shei_px_purchases';
  function doneList() { try { var a = JSON.parse(sGet('localStorage', PK)); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function purchase(order) {
    if (!P.evOn('Purchase') || !order) return false;
    var ref = String(order.ref || '');
    if (!/^ORD-\d{6}-[A-Z0-9]{5}$/.test(ref) || !Array.isArray(order.items) || !order.items.length) { P.log('skip Purchase: not a confirmed order', ref); return false; }
    if (memDone[ref] || doneList().indexOf(ref) > -1) { P.log('skip duplicate Purchase', ref); return false; }
    memDone[ref] = 1;
    var a = doneList(); a.push(ref); sSet('localStorage', PK, JSON.stringify(a.slice(-50)));   // mark BEFORE sending
    var o = pack(order.items.map(function (i) { return { id: i.pid, name: i.name, price: i.price, qty: i.qty, cat: i.cat, variant: i.variant }; }));
    var sub = num(order.subtotal), tot = num(order.total);
    if (C.purchaseValue !== 'subtotal' && tot > 0) o.value = tot; else if (sub > 0) o.value = sub;
    if (o.contents.length !== 1) delete o.variant;
    return P.send('Purchase', o, ref, true);   // eventID = order ref. 4th arg: don't relay - submit_order.php sends the server-side Purchase with this same ID
  }

  w.SheiTrack = { viewContent: viewContent, addToCart: addToCart, initiateCheckout: initiateCheckout, purchase: purchase, pageView: P.pageView };
})(window);