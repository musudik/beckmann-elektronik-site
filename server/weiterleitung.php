<?php
/* 301-Weiterleitung alter Artikeladressen von beckmann-elektronik.de (WordPress/WooCommerce).
   Aufruf über .htaccess: /produkt/<slug>/ und /produkt/<slug>/?lang=en  ->  /weiterleitung.php?s=<slug>&l=(en|…)
   Ziel: eigene Artikelseite (/produkt/<slug>/ bzw. /en/produkt/<slug>/) oder die Zeile des Artikels auf seiner
   Serienseite (/supplier/<hersteller>/<serie>/#<slug>). Die Zuordnung erzeugt der Build in _weiterleitung/*.php
   (aus content/katalog.json, siehe src/weiterleitung.11ty.js). Unbekannte Adressen -> Katalogsuche ?q=<slug>. */

$slug = strtolower(trim((string)($_GET['s'] ?? ''), '/'));
$en = strncmp((string)($_GET['l'] ?? ''), 'en', 2) === 0;
$ordner = __DIR__ . '/_weiterleitung/';

function ziel(string $slug, bool $en, string $ordner): ?string {
  if (!preg_match('/^[a-z0-9-]{1,200}$/', $slug)) return null;
  $teil = preg_replace('/[^a-z0-9]/', '_', substr($slug, 0, 2));
  if (!is_file($ordner . $teil . '.php')) return null;
  $karte = include $ordner . $teil . '.php';
  if (!isset($karte[$slug])) return null;
  $nr = $karte[$slug];
  if ($nr < 0) return ($en ? '/en' : '') . '/produkt/' . $slug . '/';
  $seiten = include $ordner . 'seiten.php';
  return $seiten[$nr][$en ? 1 : 0] . '#' . $slug;
}

$url = ziel($slug, $en, $ordner);
/* Dubletten aus dem alten Shop: "<slug>-2" -> "<slug>" */
if ($url === null && preg_match('/^(.+)-\d$/', $slug, $m)) $url = ziel($m[1], $en, $ordner);
if ($url === null) {
  $seiten = include $ordner . 'seiten.php';
  $url = $seiten[0][$en ? 1 : 0] . ($slug !== '' ? '?q=' . rawurlencode($slug) : '');
}
header('Cache-Control: public, max-age=86400');
header('Location: ' . $url, true, 301);
