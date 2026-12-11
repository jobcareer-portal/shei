<?php
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config.php';
const MAX_QTY = 10;
const SHIP = ['in' => 70, 'out' => 110];

function fail($m, $c = 400) { http_response_code($c); echo json_encode(['ok'=>false,'error'=>$m], JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Invalid request', 405);
if (!empty($_POST['website'])) { echo json_encode(['ok'=>true,'ref'=>'ORD-0','total'=>0]); exit; } // honeypot

// Price + stock come from the published catalog, never from the browser
$cat = json_decode(@file_get_contents(__DIR__.'/data/products.json'), true) ?: [];
$byId = [];
foreach ($cat as $x) if (is_array($x) && isset($x['id'])) $byId[(string)$x['id']] = $x;

// Cart checkout sends `items` (JSON list of {id, qty, variant}); "Buy now" sends product_id / qty / variant
if (isset($_POST['items'])) {
    $req = json_decode((string)$_POST['items'], true);
    if (!is_array($req) || !$req || count($req) > 20) fail('কার্ট সঠিক নয়');
} else {
    $req = [['id' => $_POST['product_id'] ?? '', 'qty' => $_POST['qty'] ?? 1, 'variant' => $_POST['variant'] ?? '']];
}
$lines = [];
foreach ($req as $it) {
    if (!is_array($it)) fail('কার্ট সঠিক নয়');
    $p = $byId[(string)($it['id'] ?? '')] ?? null;
    if (!$p || ($p['visible'] ?? true) === false || ($p['stock'] ?? 'in') !== 'in') fail('পণ্যটি এখন পাওয়া যাচ্ছে না');
    $q = (int)($it['qty'] ?? 1); $v = trim((string)($it['variant'] ?? ''));
    if ($q < 1 || $q > MAX_QTY) fail('পরিমাণ সঠিক নয়');
    if (!empty($p['variants'])) { if (!in_array($v, $p['variants'], true)) fail('ভ্যারিয়েন্ট সঠিক নয়'); } else { $v = ''; }
    $k = $p['id'] . '|' . $v;
    if (isset($lines[$k])) { $lines[$k]['qty'] += $q; if ($lines[$k]['qty'] > MAX_QTY) fail('পরিমাণ সঠিক নয়'); }
    else $lines[$k] = ['pid'=>$p['id'], 'name'=>$p['name'], 'variant'=>$v, 'qty'=>$q, 'price'=>(int)$p['price']];
}
$lines = array_values($lines);

$name = trim($_POST['name'] ?? ''); $phone = trim($_POST['phone'] ?? '');
$norm = fn($s) => trim((string)preg_replace('/\s+/u', ' ', (string)$s));
$street = $norm($_POST['street'] ?? ''); $city = $norm($_POST['city'] ?? ''); $district = $norm($_POST['district'] ?? '');
$zip = strtr(trim((string)($_POST['zip'] ?? '')), ['০'=>'0','১'=>'1','২'=>'2','৩'=>'3','৪'=>'4','৫'=>'5','৬'=>'6','৭'=>'7','৮'=>'8','৯'=>'9']);
$notes = trim($_POST['notes'] ?? '');
$area = ($_POST['delivery'] ?? 'in') === 'out' ? 'out' : 'in';
if ($name === '' || mb_strlen($name) > 100)       fail('নাম সঠিক নয়');
if (!preg_match('/^01[3-9][0-9]{8}$/', $phone))   fail('মোবাইল নম্বর সঠিক নয়');
if (mb_strlen($street) < 5 || mb_strlen($street) > 200)     fail('রাস্তা/বাড়ির ঠিকানা সঠিক নয়');
if (mb_strlen($city) < 2 || mb_strlen($city) > 60)          fail('শহরের নাম সঠিক নয়');
if (mb_strlen($district) < 2 || mb_strlen($district) > 60)  fail('জেলা/থানার নাম সঠিক নয়');
if (!preg_match('/^[0-9]{4}$/', $zip))                      fail('পোস্টাল কোড সঠিক নয় (৪ ডিজিট)');
$address = "$street, $district, $city - $zip"; // one-line version used by the admin panel + Telegram
if (mb_strlen($notes) > 200)                      fail('নোট খুব বড়');

$lock = sys_get_temp_dir() . '/ord_' . md5($_SERVER['REMOTE_ADDR'] ?? 'x');
if (file_exists($lock) && time() - filemtime($lock) < 30) fail('অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন', 429);

$sub = 0; $qtyTotal = 0;
foreach ($lines as $l) { $sub += $l['price'] * $l['qty']; $qtyTotal += $l['qty']; }
$del = SHIP[$area]; $total = $sub + $del;
$first = $lines[0]; $n = count($lines);
$ref = 'ORD-' . date('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
$o = ['ref'=>$ref,'time'=>date('c'),'pid'=>$first['pid'],'product'=>$n === 1 ? $first['name'] : $first['name'] . ' +' . ($n - 1) . ' more',
      'variant'=>$n === 1 ? $first['variant'] : '','qty'=>$qtyTotal,'items'=>$lines,'name'=>$name,'phone'=>$phone,
      'street'=>$street,'city'=>$city,'district'=>$district,'zip'=>$zip,'address'=>$address,'area'=>$area,'notes'=>$notes,'subtotal'=>$sub,'delivery'=>$del,'total'=>$total,'status'=>'new'];

// 1) store (orders/ is blocked from the web by its own .htaccess)
$saved = false;
if ($h = @fopen(__DIR__.'/orders/orders.json', 'c+')) {
    flock($h, LOCK_EX);
    $a = json_decode(stream_get_contents($h), true) ?: []; $a[] = $o;
    ftruncate($h, 0); rewind($h);
    fwrite($h, json_encode($a, JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT)); fflush($h);
    flock($h, LOCK_UN); fclose($h); $saved = true;
}

// 2) Telegram
$e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
$areaTxt = $area === 'out' ? 'ঢাকার বাইরে' : 'ঢাকার ভেতরে';
$itemsTxt = '';
foreach ($lines as $l) $itemsTxt .= "📦 " . $e($l['name']) . ($l['variant'] ? ' (' . $e($l['variant']) . ')' : '') . " × {$l['qty']}\n";
$text = "🛒 <b>নতুন অর্ডার!</b> {$ref}\n\n" . $itemsTxt
      . "👤 নাম: " . $e($name) . "\n📞 মোবাইল: " . $e($phone) . "\n📍 ঠিকানা: " . $e($address) . "\n"
      . ($notes ? "📝 নোট: " . $e($notes) . "\n" : '')
      . "🚚 এলাকা: {$areaTxt} ({$del} BDT)\n💰 সাবটোটাল: {$sub} BDT\n<b>✅ সর্বমোট: {$total} BDT (COD)</b>\n🕒 " . date('d M Y, h:i A');
$ch = curl_init('https://api.telegram.org/bot' . TG_BOT_TOKEN . '/sendMessage');
curl_setopt_array($ch, [CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>['chat_id'=>TG_CHAT_ID,'text'=>$text,'parse_mode'=>'HTML'], CURLOPT_RETURNTRANSFER=>true, CURLOPT_TIMEOUT=>10]);
$res = curl_exec($ch); $http = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
$sent = $res !== false && $http === 200;
if (!$sent) error_log("Telegram send failed: $http $res");

if (!$saved && !$sent) fail('অর্ডার পাঠানো যায়নি, আবার চেষ্টা করুন বা WhatsApp-এ যোগাযোগ করুন', 502);
touch($lock);
echo json_encode(['ok'=>true,'ref'=>$ref,'time'=>$o['time'],'items'=>$lines,'total'=>$total,'subtotal'=>$sub,'delivery'=>$del], JSON_UNESCAPED_UNICODE);

// 3) Meta Conversions API: server-side Purchase (after the customer already has their response; never blocks or breaks checkout)
require_once __DIR__ . '/capi.php';
if (capi_enabled()) { capi_finish(); capi_purchase($o); }