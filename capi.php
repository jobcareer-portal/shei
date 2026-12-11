<?php
// SHEI — Meta Conversions API (server-side tracking) helper.
// Settings live in config.php (META_PIXEL_ID, META_CAPI_TOKEN, ...). Nothing secret is stored in this file.

function capi_cfg($k, $d = '') { return defined($k) ? constant($k) : $d; }

function capi_enabled() {
    return preg_match('/^\d{8,20}$/', (string)capi_cfg('META_PIXEL_ID')) === 1
        && strlen((string)capi_cfg('META_CAPI_TOKEN')) > 20;
}

function capi_hash($v) { $v = trim((string)$v); return $v === '' ? null : hash('sha256', $v); }
function capi_lc($v)   { return mb_strtolower(trim((string)$v), 'UTF-8'); }
function capi_alnum($v){ return preg_replace('/[^\p{L}\p{N}]/u', '', capi_lc($v)); }

// 01712345678 -> 8801712345678 (Meta wants country code + number, digits only)
function capi_phone($p) {
    $d = preg_replace('/\D+/', '', (string)$p);
    return preg_match('/^01[3-9]\d{8}$/', $d) ? '880' . substr($d, 1) : $d;
}

function capi_ip() {
    foreach (['HTTP_CF_CONNECTING_IP', 'REMOTE_ADDR'] as $k) {
        $ip = $_SERVER[$k] ?? '';
        if ($ip !== '' && filter_var($ip, FILTER_VALIDATE_IP)) return $ip;
    }
    return '';
}

function capi_valid_fb($v) { return is_string($v) && preg_match('/^fb\.\d\.\d{10,13}\.[\w\-]{4,300}$/', $v) === 1; }

// Browser identifiers: fbp / fbc come from the visitor's cookies (or the page URL's fbclid as a fallback for fbc)
function capi_user_data($fbp = '', $fbc = '', $url = '') {
    $u = ['client_user_agent' => substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 500)];
    if (($ip = capi_ip()) !== '') $u['client_ip_address'] = $ip;
    $fbp = capi_valid_fb($fbp) ? $fbp : ($_COOKIE['_fbp'] ?? '');
    $fbc = capi_valid_fb($fbc) ? $fbc : ($_COOKIE['_fbc'] ?? '');
    if (!capi_valid_fb($fbc) && $url !== '') {
        parse_str((string)parse_url($url, PHP_URL_QUERY), $q);
        if (!empty($q['fbclid']) && is_string($q['fbclid']) && preg_match('/^[\w\-]{4,300}$/', $q['fbclid'])) $fbc = 'fb.1.' . time() . '000.' . $q['fbclid'];
    }
    if (capi_valid_fb($fbp)) $u['fbp'] = $fbp;
    if (capi_valid_fb($fbc)) $u['fbc'] = $fbc;
    return $u;
}

// Keep only the custom_data keys we use, with sane types and sizes (browser input is untrusted)
function capi_clean_custom($c) {
    $o = [];
    if (!is_array($c)) return $o;
    if (isset($c['value']) && is_numeric($c['value'])) $o['value'] = round((float)$c['value'], 2);
    $o['currency'] = (isset($c['currency']) && is_string($c['currency']) && preg_match('/^[A-Za-z]{3}$/', $c['currency'])) ? strtoupper($c['currency']) : 'BDT';
    if (isset($c['num_items']) && is_numeric($c['num_items'])) $o['num_items'] = max(0, min(1000, (int)$c['num_items']));
    foreach (['content_type', 'content_name', 'content_category', 'variant'] as $k)
        if (isset($c[$k]) && is_string($c[$k])) $o[$k] = mb_substr($c[$k], 0, 250);
    if (isset($c['content_ids']) && is_array($c['content_ids']))
        $o['content_ids'] = array_slice(array_map(fn($x) => mb_substr((string)$x, 0, 80), array_filter($c['content_ids'], 'is_scalar')), 0, 30);
    if (isset($c['contents']) && is_array($c['contents'])) {
        $o['contents'] = [];
        foreach (array_slice($c['contents'], 0, 30) as $x)
            if (is_array($x) && isset($x['id'])) $o['contents'][] = ['id' => mb_substr((string)$x['id'], 0, 80), 'quantity' => max(1, min(1000, (int)($x['quantity'] ?? 1))), 'item_price' => round((float)($x['item_price'] ?? 0), 2)];
    }
    return $o;
}

function capi_event($name, $id, $time, $url, array $userData, array $custom) {
    $e = ['event_name' => $name, 'event_time' => (int)$time, 'event_id' => (string)$id, 'action_source' => 'website', 'user_data' => $userData];
    if ($url !== '') $e['event_source_url'] = $url;
    if ($custom) $e['custom_data'] = $custom;
    return $e;
}

// POST a batch of events to Meta. Returns true on HTTP 200. Never throws.
function capi_send(array $events) {
    if (!$events || !capi_enabled()) return false;
    $body = ['data' => array_values($events), 'access_token' => (string)capi_cfg('META_CAPI_TOKEN')]; // token in body, so it never appears in URLs/logs
    if (($t = (string)capi_cfg('META_TEST_CODE')) !== '') $body['test_event_code'] = $t;
    $url = 'https://graph.facebook.com/' . capi_cfg('META_API_VERSION', 'v23.0') . '/' . capi_cfg('META_PIXEL_ID') . '/events';
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE), CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 3, CURLOPT_TIMEOUT => 6]);
    $res = curl_exec($ch); $http = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($res === false || $http !== 200) { error_log('Meta CAPI failed: HTTP ' . $http . ' ' . substr((string)$res, 0, 400)); return false; }
    return true;
}

// Server-confirmed order -> Purchase. event_id = order ref, the same ID the browser pixel uses, so Meta counts it once.
function capi_purchase(array $o) {
    try {
        $contents = []; $ids = [];
        foreach ($o['items'] as $l) { $ids[] = (string)$l['pid']; $contents[] = ['id' => (string)$l['pid'], 'quantity' => (int)$l['qty'], 'item_price' => (float)$l['price']]; }
        $value = capi_cfg('META_PURCHASE_VALUE', 'total') === 'subtotal' ? $o['subtotal'] : $o['total'];
        $custom = ['value' => (float)$value, 'currency' => 'BDT', 'content_type' => 'product', 'content_ids' => $ids, 'contents' => $contents,
                   'num_items' => (int)$o['qty'], 'order_id' => $o['ref']];
        if (count($o['items']) === 1) { $custom['content_name'] = $o['items'][0]['name']; if ($o['items'][0]['variant'] !== '') $custom['variant'] = $o['items'][0]['variant']; }

        $u = capi_user_data('', '', (string)($_SERVER['HTTP_REFERER'] ?? ''));
        $parts = preg_split('/\s+/u', capi_lc($o['name']), 2);
        $phone = capi_phone($o['phone']);
        $u['ph'] = [capi_hash($phone)];
        $u['external_id'] = [capi_hash($phone)];
        if (!empty($parts[0])) $u['fn'] = [capi_hash(preg_replace('/[^\p{L}\p{N}]/u', '', $parts[0]))];
        if (!empty($parts[1])) $u['ln'] = [capi_hash(preg_replace('/[^\p{L}\p{N}]/u', '', $parts[1]))];
        if (capi_alnum($o['city']) !== '') $u['ct'] = [capi_hash(capi_alnum($o['city']))];
        if ($o['zip'] !== '') $u['zp'] = [capi_hash($o['zip'])];
        $u['country'] = [capi_hash('bd')];

        return capi_send([capi_event('Purchase', $o['ref'], time(), (string)($_SERVER['HTTP_REFERER'] ?? ''), $u, $custom)]);
    } catch (Throwable $e) { error_log('Meta CAPI purchase error: ' . $e->getMessage()); return false; }
}

// Send the HTTP response to the visitor now, keep running to talk to Meta (so checkout never waits on Meta)
function capi_finish() {
    ignore_user_abort(true);
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    elseif (function_exists('litespeed_finish_request')) litespeed_finish_request();
    else { @ob_flush(); @flush(); }
}