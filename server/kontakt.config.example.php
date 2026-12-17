<?php
/* Vorlage für die Zugangsdaten des Kontaktformulars (server/kontakt.php).
   Kopieren nach kontakt.config.php EINE EBENE ÜBER dem Web-Ordner:
     lokal:   in den Projektordner (neben _site/)    – ist in .gitignore, kommt nie ins Git
     Hetzner: neben public_html/ (nicht hinein)      – rsync --delete löscht es dort nicht
   Statt dieser Datei gehen auch Umgebungsvariablen: KONTAKT_MAIL, SMTP_HOST, SMTP_PORT, SMTP_SICHERHEIT,
   SMTP_USER, SMTP_PASS, KONTAKT_EMPFAENGER, KONTAKT_ABSENDER (sie haben Vorrang vor dieser Datei). */
return [
  // welches Profil gilt: 'gmail' (Test/Notlösung), 'beckmann' (eigener SMTP-Server) oder 'php' (mail() des Webspace)
  'profil' => 'gmail',

  'gmail' => [
    'benutzer'   => 'deine.adresse@gmail.com',
    'passwort'   => 'xxxx xxxx xxxx xxxx',          // App-Passwort (Google-Konto → Sicherheit → App-Passwörter), nicht das normale Passwort
    'empfaenger' => 'info@beckmann-elektronik.de',  // zum Testen z. B. die eigene Adresse
  ],

  'beckmann' => [
    'host'       => 'mail.your-server.de',          // bei Hetzner: Server laut konsoleH / Mail-Einstellungen
    'port'       => 587,
    'sicherheit' => 'tls',                          // 'tls' (STARTTLS, Port 587) oder 'ssl' (Port 465)
    'benutzer'   => 'webseite@beckmann-elektronik.de',
    'passwort'   => '',
    'absender'   => 'webseite@beckmann-elektronik.de',
    'empfaenger' => 'info@beckmann-elektronik.de',
  ],
];
