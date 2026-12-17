<?php
/* Kontaktformular von beckmann-elektronik.de – läuft auf dem eigenen Webspace (Hetzner), ohne externen Dienst.
   - Jede Anfrage geht per E-Mail an EMPFAENGER (mit Anhang, falls einer hochgeladen wurde). Gespeichert wird nichts:
     keine Datenbank, keine Datei, der Anhang wird nur aus dem temporären Upload-Ordner gelesen und von PHP gelöscht.
   - Spam-Schutz ohne Drittanbieter: unsichtbares Feld "_gotcha" (Honeypot) und Zeitprüfung "_ms" (wie lange die Seite
     offen war, gemessen im Browser; Bots schicken sofort oder ohne JavaScript).
   - Datenschutz-Häkchen "einwilligung" ist Pflicht.
   Antwort: JSON {"ok":true} bzw. HTTP 400/500 mit {"ok":false,"fehler":"…"} (assets/site.js zeigt den Text aus site.json).

   Versand (Umgebungsvariable KONTAKT_MAIL oder 'profil' in kontakt.config.php):
     gmail     smtp.gmail.com:587 (STARTTLS) mit Gmail-Adresse + App-Passwort – zum Testen / als Notlösung
     beckmann  SMTP-Server von Beckmann (Host/Port/Benutzer aus SMTP_HOST, SMTP_PORT, SMTP_USER …)
     php       PHP mail() des Webspace (Standard, wenn nichts gesetzt ist)
   Zugangsdaten nie ins Git: entweder als Umgebungsvariablen (SMTP_USER, SMTP_PASS, …) oder in kontakt.config.php
   EINE EBENE ÜBER dem Web-Ordner (lokal: im Projektordner neben _site/; auf Hetzner: neben public_html/).
   Vorlage: server/kontakt.config.example.php */

$cfg = einstellungen();
define('EMPFAENGER', $cfg['empfaenger']);
define('ABSENDER', $cfg['absender']);   // Gmail: die Gmail-Adresse selbst; Beckmann: Adresse der eigenen Domain (SPF/DKIM)
const MIN_SEKUNDEN = 3;                                // schneller ausgefüllt = Bot
const MAX_MB = 5;
const FORMATE = ['pdf', 'xlsx', 'xls', 'csv', 'docx', 'doc', 'png', 'jpg', 'jpeg'];
const FELDER = [   // Feldname => Beschriftung in der E-Mail (Reihenfolge wie im Formular, siehe content/site.json)
  'company' => 'Unternehmen', 'salutation' => 'Anrede', 'firstname' => 'Vorname', 'surname' => 'Nachname',
  'email' => 'E-Mail', 'phone' => 'Telefon', 'street' => 'Straße', 'postcode' => 'PLZ', 'place' => 'Ort',
  'yourquestion' => 'Anfrage',
];
const PFLICHT = ['company', 'email', 'yourquestion'];

date_default_timezone_set('Europe/Berlin');
header('Content-Type: application/json; charset=utf-8');

/* Einstellungen: Vorgaben je Profil < kontakt.config.php < Umgebungsvariablen */
function einstellungen(): array {
  $datei = [];
  foreach ([__DIR__ . '/../kontakt.config.php', __DIR__ . '/kontakt.config.php'] as $f) {
    if (is_file($f)) { $datei = (array)include $f; break; }
  }
  $env = fn(string $k) => ($v = getenv($k)) !== false && $v !== '' ? $v : null;
  $profil = strtolower($env('KONTAKT_MAIL') ?? $datei['profil'] ?? 'php');
  $vorgabe = [
    'gmail'    => ['host' => 'smtp.gmail.com', 'port' => 587, 'sicherheit' => 'tls'],
    'beckmann' => ['host' => '', 'port' => 587, 'sicherheit' => 'tls'],
    'php'      => [],
  ][$profil] ?? null;
  if ($vorgabe === null) antwort(500, ['ok' => false, 'fehler' => 'KONTAKT_MAIL unbekannt']);
  $p = array_merge(['host' => '', 'port' => 587, 'sicherheit' => 'tls', 'benutzer' => '', 'passwort' => '',
    'empfaenger' => 'info@beckmann-elektronik.de', 'absender' => 'webseite@beckmann-elektronik.de'],
    $vorgabe, $datei[$profil] ?? [], array_filter([
      'host' => $env('SMTP_HOST'), 'port' => $env('SMTP_PORT'), 'sicherheit' => $env('SMTP_SICHERHEIT'),
      'benutzer' => $env('SMTP_USER'), 'passwort' => $env('SMTP_PASS'),
      'empfaenger' => $env('KONTAKT_EMPFAENGER'), 'absender' => $env('KONTAKT_ABSENDER')]));
  if ($profil === 'gmail' && empty($datei['gmail']['absender']) && !$env('KONTAKT_ABSENDER')) $p['absender'] = $p['benutzer'];   // Gmail schreibt den Absender sonst um
  if ($profil === 'gmail' && empty($datei['gmail']['empfaenger']) && !$env('KONTAKT_EMPFAENGER')) $p['empfaenger'] = $p['benutzer'];   // Gmail-Test: nie an info@ von Beckmann
  $p['profil'] = $profil;
  return $p;
}
header('X-Robots-Tag: noindex');

function antwort(int $code, array $daten): void {
  http_response_code($code);
  echo json_encode($daten, JSON_UNESCAPED_UNICODE);
  exit;
}
/* Kopfzeilen dürfen keine Zeilenumbrüche enthalten (sonst könnte jemand weitere Empfänger einschleusen) */
function einzeilig(string $s): string { return trim(preg_replace('/[\r\n\t]+/', ' ', $s)); }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') antwort(405, ['ok' => false, 'fehler' => 'POST erwartet']);

/* Anfragen von fremden Seiten ablehnen (Browser senden Origin bei fetch) */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
  $o = parse_url($origin);
  if (($o['host'] ?? '') . (isset($o['port']) ? ':' . $o['port'] : '') !== ($_SERVER['HTTP_HOST'] ?? '')) antwort(403, ['ok' => false, 'fehler' => 'origin']);
}

/* Honeypot gefüllt oder zu schnell: so tun, als hätte es geklappt, aber nichts senden */
if (trim($_POST['_gotcha'] ?? '') !== '') antwort(200, ['ok' => true]);
$ms = (int)($_POST['_ms'] ?? 0);
if ($ms < MIN_SEKUNDEN * 1000) antwort(200, ['ok' => true]);

$werte = [];
foreach (FELDER as $name => $label) $werte[$name] = trim((string)($_POST[$name] ?? ''));
foreach (PFLICHT as $name) if ($werte[$name] === '') antwort(400, ['ok' => false, 'fehler' => 'pflicht']);
if (!filter_var($werte['email'], FILTER_VALIDATE_EMAIL)) antwort(400, ['ok' => false, 'fehler' => 'email']);
if (empty($_POST['einwilligung'])) antwort(400, ['ok' => false, 'fehler' => 'einwilligung']);
foreach ($werte as $name => $w) if ((function_exists('mb_strlen') ? mb_strlen($w, 'UTF-8') : strlen($w)) > ($name === 'yourquestion' ? 10000 : 300)) antwort(400, ['ok' => false, 'fehler' => 'zu lang']);

/* Anhang (optional) */
$anhang = null;
if (!empty($_FILES['anhang']) && ($_FILES['anhang']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
  $f = $_FILES['anhang'];
  if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > MAX_MB * 1048576) antwort(400, ['ok' => false, 'fehler' => 'anhang']);
  $endung = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
  if (!in_array($endung, FORMATE, true) || !is_uploaded_file($f['tmp_name'])) antwort(400, ['ok' => false, 'fehler' => 'anhang']);
  $dateiname = preg_replace('/[^A-Za-z0-9._-]+/', '_', basename($f['name'])) ?: ('anhang.' . $endung);
  $anhang = ['name' => $dateiname, 'daten' => file_get_contents($f['tmp_name'])];
}

/* E-Mail zusammenbauen */
$sprache = ($_POST['_lang'] ?? 'de') === 'en' ? 'EN' : 'DE';
$name = einzeilig(trim($werte['firstname'] . ' ' . $werte['surname']));
$betreff = 'Anfrage über die Webseite (' . $sprache . '): ' . einzeilig($werte['company']) . ($name !== '' ? ' – ' . $name : '');
$text = "Neue Anfrage über das Kontaktformular auf beckmann-elektronik.de\n\n";
foreach (FELDER as $feld => $label) {
  if ($werte[$feld] === '') continue;
  $text .= $feld === 'yourquestion' ? "\n$label:\n" . $werte[$feld] . "\n" : str_pad($label . ':', 14) . einzeilig($werte[$feld]) . "\n";
}
$text .= "\nDatenschutzerklärung bestätigt: ja\nSeite: " . einzeilig($_SERVER['HTTP_REFERER'] ?? '–') . "\nGesendet: " . date('d.m.Y H:i') . "\n";
if ($anhang) $text .= 'Anhang: ' . $anhang['name'] . "\n";

/* HTML-Fassung im Beckmann-Design (Logo als eingebettetes Bild, nur Inline-Styles: so zeigen es Gmail/Outlook richtig an) */
$h = fn(string $s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
$zeilen = '';
foreach (FELDER as $feld => $label) {
  if ($werte[$feld] === '' || $feld === 'yourquestion') continue;
  $wert = $feld === 'email' ? '<a href="mailto:' . $h($werte[$feld]) . '" style="color:#0275a0">' . $h($werte[$feld]) . '</a>' : $h(einzeilig($werte[$feld]));
  $zeilen .= '<tr><td style="padding:7px 12px 7px 0;color:#5b6b7a;font-size:14px;white-space:nowrap;vertical-align:top;border-bottom:1px solid #e3e9ef">' . $h($label)
    . '</td><td style="padding:7px 0;font-size:15px;color:#0d2235;border-bottom:1px solid #e3e9ef">' . $wert . '</td></tr>';
}
$logoDatei = __DIR__ . '/assets/logo.png';
$logo = is_file($logoDatei) ? file_get_contents($logoDatei) : null;
$seite = einzeilig($_SERVER['HTTP_REFERER'] ?? '');
$html = '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>'
  . '<body style="margin:0;padding:0;background:#eef3f7;font-family:\'Source Sans 3\',Segoe UI,Arial,sans-serif">'
  . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f7"><tr><td align="center" style="padding:24px 12px">'
  . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden">'
  // Kopf: Logo auf Weiß, darunter dunkelblaues Band mit orangem Strich
  . '<tr><td style="padding:22px 28px;background:#ffffff">'
  . ($logo ? '<img src="cid:logo@beckmann" width="220" alt="Beckmann Elektronik" style="display:block;width:220px;height:auto;border:0">' : '<strong style="font-size:20px;color:#06304a">Beckmann Elektronik</strong>')
  . '</td></tr>'
  . '<tr><td style="background:#071626;padding:20px 28px;border-top:4px solid #f39c33">'
  . '<div style="color:#5ec1ec;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase">Kontaktformular · ' . $sprache . '</div>'
  . '<div style="color:#ffffff;font-size:22px;font-weight:700;margin-top:4px">Neue Anfrage von ' . $h(einzeilig($werte['company'])) . '</div>'
  . '<div style="color:#9fb3c6;font-size:14px;margin-top:4px">' . date('d.m.Y, H:i') . ' Uhr</div></td></tr>'
  // Inhalt
  . '<tr><td style="padding:24px 28px 8px">'
  . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' . $zeilen . '</table></td></tr>'
  . '<tr><td style="padding:16px 28px 8px"><div style="font-size:14px;color:#5b6b7a;margin-bottom:6px">Anfrage</div>'
  . '<div style="background:#eef3f7;border-left:4px solid #0275a0;padding:14px 16px;font-size:15px;line-height:1.5;color:#0d2235;white-space:pre-wrap">' . $h($werte['yourquestion']) . '</div></td></tr>'
  . ($anhang ? '<tr><td style="padding:8px 28px;font-size:14px;color:#0d2235">📎 Anhang: <strong>' . $h($anhang['name']) . '</strong></td></tr>' : '')
  . '<tr><td style="padding:18px 28px 26px"><a href="mailto:' . $h($werte['email']) . '?subject=' . rawurlencode('Re: Ihre Anfrage bei Beckmann Elektronik') . '" style="display:inline-block;background:#f39c33;color:#1d1206;font-weight:700;text-decoration:none;padding:11px 22px;border-radius:999px;font-size:14px;letter-spacing:.04em">ANTWORTEN</a>'
  . '<div style="font-size:12px;color:#8a99a8;margin-top:14px">Datenschutzerklärung bestätigt: ja' . ($seite !== '' ? ' · Seite: <a href="' . $h($seite) . '" style="color:#8a99a8">' . $h($seite) . '</a>' : '') . '</div></td></tr>'
  // Fuß
  . '<tr><td style="background:#071626;padding:20px 28px;color:#9fb3c6;font-size:13px;line-height:1.6">'
  . '<strong style="color:#ffffff">Beckmann Elektronik GmbH</strong><br>Dieselstraße 7 · 85232 Bergkirchen<br>'
  . 'Tel. +49 (0) 8131 3118-0 · <a href="https://beckmann-elektronik.de/" style="color:#5ec1ec;text-decoration:none">beckmann-elektronik.de</a>'
  . '<div style="margin-top:10px;font-size:12px;color:#6f8599">Diese E-Mail wurde automatisch vom Kontaktformular der Webseite erzeugt. Antworten gehen direkt an den Absender der Anfrage.</div>'
  . '</td></tr></table></td></tr></table></body></html>';

/* MIME: mixed [ related [ alternative [Text, HTML], Logo ], Anhang? ] */
$teil = fn(string $typ, string $daten, array $extra = []) => "Content-Type: $typ\r\nContent-Transfer-Encoding: base64\r\n" . implode('', array_map(fn($z) => "$z\r\n", $extra)) . "\r\n" . chunk_split(base64_encode($daten));
$g1 = 'm_' . bin2hex(random_bytes(10)); $g2 = 'r_' . bin2hex(random_bytes(10)); $g3 = 'a_' . bin2hex(random_bytes(10));
$alternativ = "--$g3\r\n" . $teil('text/plain; charset=UTF-8', $text) . "--$g3\r\n" . $teil('text/html; charset=UTF-8', $html) . "--$g3--\r\n";
$related = "--$g2\r\nContent-Type: multipart/alternative; boundary=\"$g3\"\r\n\r\n" . $alternativ
  . ($logo ? "--$g2\r\n" . $teil('image/png; name="logo.png"', $logo, ['Content-ID: <logo@beckmann>', 'Content-Disposition: inline; filename="logo.png"']) : '') . "--$g2--\r\n";
$body = "--$g1\r\nContent-Type: multipart/related; boundary=\"$g2\"\r\n\r\n" . $related
  . ($anhang ? "--$g1\r\n" . $teil('application/octet-stream; name="' . $anhang['name'] . '"', $anhang['daten'], ['Content-Disposition: attachment; filename="' . $anhang['name'] . '"']) : '')
  . "--$g1--\r\n";
$kopf = [
  'From: =?UTF-8?B?' . base64_encode('Webseite Beckmann Elektronik') . '?= <' . ABSENDER . '>',
  'Reply-To: ' . einzeilig($werte['email']),
  'MIME-Version: 1.0',
  'Content-Type: multipart/mixed; boundary="' . $g1 . '"',
];
$betreffKodiert = '=?UTF-8?B?' . base64_encode($betreff) . '?=';
if ($cfg['profil'] === 'php') {
  $ok = mail(EMPFAENGER, $betreffKodiert, $body, implode("\r\n", $kopf), '-f' . ABSENDER);
} else {
  $kopf = array_merge(['Date: ' . date('r'), 'To: <' . EMPFAENGER . '>', 'Subject: ' . $betreffKodiert,
    'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . substr(strrchr(ABSENDER, '@'), 1) . '>'], $kopf);
  $ok = smtp_senden($cfg, implode("\r\n", $kopf) . "\r\n\r\n" . $body);
}
antwort($ok ? 200 : 500, $ok ? ['ok' => true] : ['ok' => false, 'fehler' => 'mail']);

/* Schlanker SMTP-Versand (STARTTLS oder SSL, AUTH LOGIN), ohne Zusatzbibliothek. Fehler landen im PHP-Fehlerlog, nie beim Besucher. */
function smtp_senden(array $c, string $nachricht): bool {
  $tls = $c['sicherheit'] === 'ssl';
  $s = @stream_socket_client(($tls ? 'ssl://' : 'tcp://') . $c['host'] . ':' . (int)$c['port'], $nr, $txt, 15);
  if (!$s) { error_log("kontakt.php: keine Verbindung zu {$c['host']}: $txt"); return false; }
  stream_set_timeout($s, 15);
  $lies = function () use ($s): string { $a = ''; while (($z = fgets($s, 2048)) !== false) { $a .= $z; if (strlen($z) < 4 || $z[3] === ' ') break; } return $a; };
  $befehl = function (?string $cmd, string $erwartet, bool $geheim = false) use ($s, $lies): bool {
    if ($cmd !== null) fwrite($s, $cmd . "\r\n");
    $a = $lies();
    if (strncmp($a, $erwartet, strlen($erwartet)) === 0) return true;
    error_log('kontakt.php: SMTP ' . ($geheim ? '(Anmeldung)' : (string)$cmd) . ' -> ' . trim($a));
    return false;
  };
  $name = 'beckmann-elektronik.de';
  $ok = $befehl(null, '220') && $befehl("EHLO $name", '250');
  if ($ok && $c['sicherheit'] === 'tls') {
    $ok = $befehl('STARTTLS', '220') && stream_socket_enable_crypto($s, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)
      && $befehl("EHLO $name", '250');
  }
  if ($ok && $c['benutzer'] !== '') {
    $ok = $befehl('AUTH LOGIN', '334') && $befehl(base64_encode($c['benutzer']), '334', true) && $befehl(base64_encode($c['passwort']), '235', true);
  }
  // Punkt am Zeilenanfang verdoppeln (SMTP-Regel), sonst endet die Nachricht vorzeitig
  $daten = preg_replace('/^\./m', '..', str_replace(["\r\n", "\n"], ["\n", "\r\n"], $nachricht));
  $ok = $ok && $befehl('MAIL FROM:<' . ABSENDER . '>', '250') && $befehl('RCPT TO:<' . EMPFAENGER . '>', '25')
    && $befehl('DATA', '354') && $befehl($daten . "\r\n.", '250');
  @fwrite($s, "QUIT\r\n");
  fclose($s);
  return $ok;
}
