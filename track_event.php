<?php
// Receives browser events (PageView, ViewContent, AddToCart, InitiateCheckout) and forwards them to Meta's
// Conversions API with the SAME event_id the browser pixel used, so Meta merges them into one event.
// Purchase is NOT accepted here: submit_order.php sends it after the order is saved.
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config.php';
require __DIR__ . '/capi.php';
function done($c = 200) { http_response_code($c); echo '{"ok":' . ($c < 300 ? 'true' : 'false') . '}'; exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') done(405);
if (!capi_enabled()) done();                                   // not configured yet: do nothing
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== parse_url('//' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) done(403);

// simple per-IP limit: 120 events / minute
$rl = sys_get_temp_dir() . '/capi_rl_' . md5(capi_ip());
$win = (int)(time() / 60); $n = 0;
if (($h = @fopen($rl, 'c+'))) {
    flock($h, LOCK_EX); [$w, $c] = array_pad(explode('|', (string)stream_get_contents($h)), 2, 0);
    $n = ((int)$w === $win ? (int)$c : 0) + 1;
    ftruncate($h, 0); rewind($h); fwrite($h, $win . '|' . $n); flock($h, LOCK_UN); fclose($h);
}
if ($n > 120) done(429);

$j = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true);
if (!is_array($j)) done(400);
$name = (string)($j['event_name'] ?? ''); $id = (string)($j['event_id'] ?? '');
if (!in_array($name, ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout'], true) || !preg_match('/^[A-Za-z0-9_\-]{6,80}$/', $id)) done(400);

$url = (string)($j['url'] ?? '');
if (!preg_match('#^https?://#i', $url) || strlen($url) > 1000) $url = '';
$t = (int)($j['event_time'] ?? 0); if ($t < time() - 6 * 86400 || $t > time() + 60) $t = time();

$ev = capi_event($name, $id, $t, $url, capi_user_data((string)($j['fbp'] ?? ''), (string)($j['fbc'] ?? ''), $url), capi_clean_custom($j['custom_data'] ?? []));
echo '{"ok":true}';
capi_finish();
capi_send([$ev]);