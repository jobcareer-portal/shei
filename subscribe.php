<?php
// Newsletter sign-up: stores the email in orders/subscribers.json (orders/ is blocked from the web by its own .htaccess)
// and sends a Telegram message if the bot is configured in config.php.
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/config.php';
function fail($m, $c = 400) { http_response_code($c); echo json_encode(['ok'=>false,'error'=>$m], JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Invalid request', 405);
if (!empty($_POST['website'])) { echo json_encode(['ok'=>true]); exit; } // honeypot

$email = strtolower(trim((string)($_POST['email'] ?? '')));
if ($email === '' || strlen($email) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email address');

$lock = sys_get_temp_dir() . '/nl_' . md5($_SERVER['REMOTE_ADDR'] ?? 'x');
if (file_exists($lock) && time() - filemtime($lock) < 10) fail('Please wait a moment and try again', 429);

$h = @fopen(__DIR__ . '/orders/subscribers.json', 'c+');
if (!$h) fail('Could not save, please try again later', 500);
flock($h, LOCK_EX);
$a = json_decode(stream_get_contents($h), true) ?: [];
$new = true;
foreach ($a as $s) if (($s['email'] ?? '') === $email) { $new = false; break; }
if ($new && count($a) < 20000) {
    $a[] = ['email' => $email, 'time' => date('c')];
    ftruncate($h, 0); rewind($h);
    fwrite($h, json_encode($a, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)); fflush($h);
}
flock($h, LOCK_UN); fclose($h);
touch($lock);

if ($new && defined('TG_BOT_TOKEN') && TG_BOT_TOKEN !== '' && TG_BOT_TOKEN !== 'PASTE_BOT_TOKEN_HERE') {
    $ch = curl_init('https://api.telegram.org/bot' . TG_BOT_TOKEN . '/sendMessage');
    curl_setopt_array($ch, [CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>['chat_id'=>TG_CHAT_ID,'text'=>"📧 <b>New newsletter subscriber</b>\n" . htmlspecialchars($email, ENT_QUOTES, 'UTF-8'),'parse_mode'=>'HTML'], CURLOPT_RETURNTRANSFER=>true, CURLOPT_TIMEOUT=>10]);
    curl_exec($ch); curl_close($ch);
}
echo json_encode(['ok'=>true]);