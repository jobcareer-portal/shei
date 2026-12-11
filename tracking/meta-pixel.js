/* SHEI — Meta Pixel loader (core). Reads tracking/pixel-config.js. Do not put your Pixel ID here. */
(function (w, d) {
  'use strict';
  if (w.SheiPixel) return; // file included twice -> do nothing the second time

  var C = w.SHEI_TRACKING_CONFIG || {};
  var id = String(C.pixelId == null ? '' : C.pixelId).replace(/\s+/g, '');
  var validId = /^\d{8,20}$/.test(id);
  var blocked = location.protocol === 'file:' || (C.disableOnHosts || []).indexOf(location.hostname) > -1;
  var live = C.enabled !== false && validId && !blocked;

  function log() {
    if (C.debug && w.console) console.log.apply(console, ['[SheiPixel]'].concat([].slice.call(arguments)));
  }
  function evOn(name) { return !C.events || C.events[name] !== false; }
  function uid(name) { return name + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  if (!validId) log('No valid pixelId in tracking/pixel-config.js - events are NOT sent (dry run).');
  else if (blocked) log('Host is in disableOnHosts (or file://) - events are NOT sent (dry run).');

  // Standard Meta base code, guarded so the pixel is created and initialised exactly once per page
  if (live) {
    if (!w.fbq) {
      var n = w.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!w._fbq) w._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      var t = d.createElement('script');
      t.async = true; t.src = 'https://connect.facebook.net/en_US/fbevents.js';
      var s = d.getElementsByTagName('script')[0];
      s.parentNode.insertBefore(t, s);
    }
    if (w.__sheiPixelInit !== id) { w.fbq('init', id); w.__sheiPixelInit = id; }
  }

  function cookie(n) { var m = d.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }

  // Server-side copy of the event (Conversions API). Same event_id as the browser event => Meta de-duplicates.
  // Waits briefly (max ~2s) for Meta's _fbp cookie so the server event carries it; sends anyway if blocked.
  function relay(name, params, eventID, tries) {
    var url = C.serverEndpoint; if (!url) return;
    var fbp = cookie('_fbp'), fbc = cookie('_fbc'); tries = tries || 0;
    if (!fbp && tries < 10) { setTimeout(function () { relay(name, params, eventID, tries + 1); }, 200); return; }
    var body = JSON.stringify({ event_name: name, event_id: eventID, event_time: Math.floor(Date.now() / 1000), url: location.href, fbp: fbp, fbc: fbc, custom_data: params || {} });
    try { if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return; } catch (e) {}
    try { fetch(url, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(function () {}); } catch (e) {}
  }

  // noRelay = true: the server sends this event itself (Purchase)
  function send(name, params, eventID, noRelay) {
    log(live ? 'send' : 'skip (dry run)', name, params || {}, eventID ? { eventID: eventID } : '');
    if (!live) return false;
    eventID = eventID || uid(name);
    var ok = false;
    try { w.fbq('track', name, params || {}, { eventID: eventID }); ok = true; }
    catch (e) { log('fbq error', e); }
    if (!noRelay) relay(name, params, eventID);
    return ok;
  }

  // ---- PageView (once per distinct URL; single-page navigation = new hash = new PageView) ----
  var lastPV = '', nav = 0;
  function excluded() {
    var seg = (location.hash.slice(1) || '/').split('?')[0].split('/')[1] || '';
    return (C.excludeRoutes || []).indexOf(seg) > -1;
  }
  function pageView() {
    if (!evOn('PageView') || excluded()) return false;
    var key = location.href;
    if (key === lastPV) return false;      // same page reported already (e.g. initial load + router boot)
    lastPV = key; nav++;
    return send('PageView');
  }

  w.SheiPixel = {
    config: C,
    live: live,
    log: log,
    evOn: evOn,
    send: send,
    pageView: pageView,
    navId: function () { return nav; },     // increments on every new page view; used to dedupe ViewContent
    excluded: excluded
  };

  pageView(); // first page load
})(window, document);