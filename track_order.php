<?php
// Customer-side order status lookup. Needs BOTH the order reference and the phone number used on the order.
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config.php';
function out($a, $c = 200) { http_response_code($c); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok'=>false], 405);
usleep(200000); // slows guessing
$ref = trim((string)($_POST['ref'] ?? '')); $phone = trim((string)($_POST['phone'] ?? ''));
if (!preg_match('/^ORD-\d{6}-[A-F0-9]{5}$/', $ref) || !preg_match('/^01[3-9][0-9]{8}$/', $phone)) out(['ok'=>false], 400);
$f = __DIR__ . '/orders/orders.json';
$a = is_file($f) ? (json_decode((string)file_get_contents($f), true) ?: []) : [];
foreach ($a as $o) {
    if (($o['ref'] ?? '') === $ref && hash_equals((string)($o['phone'] ?? ''), $phone)) out(['ok'=>true, 'status'=>(string)($o['status'] ?? 'new')]);
}
out(['ok'=>false], 404);
