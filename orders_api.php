<?php
// Add to config.php:  define('ADMIN_PIN', 'choose-a-pin');
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config.php';
if (!defined('ADMIN_PIN') || ADMIN_PIN === '') { http_response_code(500); exit(json_encode(['ok'=>false,'error'=>'ADMIN_PIN not set'])); }
usleep(300000); // slows PIN guessing
if (!hash_equals((string)ADMIN_PIN, (string)($_POST['pin'] ?? ''))) { http_response_code(403); exit(json_encode(['ok'=>false,'error'=>'Wrong PIN'])); }
$act = $_POST['action'] ?? '';
function jfail($m, $c = 400) { http_response_code($c); exit(json_encode(['ok'=>false,'error'=>$m], JSON_UNESCAPED_UNICODE)); }

// Publish products: admin panel -> data/products.json (what every visitor loads)
if ($act === 'save_products') {
    $j = json_decode((string)($_POST['data'] ?? ''), true);
    $ok = is_array($j) && count($j) <= 500;
    if ($ok) foreach ($j as $x) if (!is_array($x) || !is_string($x['id'] ?? null) || !is_string($x['name'] ?? null) || !is_numeric($x['price'] ?? null)) { $ok = false; break; }
    if (!$ok) jfail('Invalid products data');
    $dir = __DIR__ . '/data'; if (!is_dir($dir)) @mkdir($dir, 0755, true);
    $dst = $dir . '/products.json';
    if (is_file($dst)) @copy($dst, $dir . '/products.bak.json');
    $tmp = $dst . '.tmp';
    if (file_put_contents($tmp, json_encode($j, JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT), LOCK_EX) === false || !rename($tmp, $dst)) jfail('data/ folder is not writable', 500);
    exit(json_encode(['ok'=>true]));
}

// Product image upload -> images/
if ($act === 'upload') {
    $u = $_FILES['img'] ?? null;
    if (!$u || $u['error'] !== UPLOAD_ERR_OK || $u['size'] > 4*1024*1024) jfail('Image missing or larger than 4 MB');
    $ext = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][(new finfo(FILEINFO_MIME_TYPE))->file($u['tmp_name'])] ?? null;
    if (!$ext) jfail('Only JPG, PNG or WEBP images');
    $dir = __DIR__ . '/images'; if (!is_dir($dir)) @mkdir($dir, 0755, true);
    $name = 'p-' . date('ymd') . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
    if (!move_uploaded_file($u['tmp_name'], $dir . '/' . $name)) jfail('images/ folder is not writable', 500);
    exit(json_encode(['ok'=>true,'path'=>'images/' . $name]));
}

$f = __DIR__ . '/orders/orders.json';
if (($_POST['action'] ?? '') === 'status' && in_array($_POST['status'] ?? '', ['new','confirmed','shipped','delivered','cancelled','returned'], true) && ($h = @fopen($f, 'c+'))) {
    flock($h, LOCK_EX);
    $a = json_decode(stream_get_contents($h), true) ?: [];
    foreach ($a as &$o) if ($o['ref'] === ($_POST['ref'] ?? '')) $o['status'] = $_POST['status'];
    ftruncate($h, 0); rewind($h); fwrite($h, json_encode($a, JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT)); fflush($h); flock($h, LOCK_UN); fclose($h);
}
$a = is_file($f) ? (json_decode(file_get_contents($f), true) ?: []) : [];
echo json_encode(['ok'=>true,'orders'=>array_reverse($a)], JSON_UNESCAPED_UNICODE);