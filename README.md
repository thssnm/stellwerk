# Stellwerk

Weichen-Rätsel mit Tagesplan. Das Spiel selbst ist eine einzige Datei (`index.html`), der Rest macht es teilbar und installierbar.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` | das ganze Spiel |
| `manifest.webmanifest` | Angaben für „Zum Startbildschirm hinzufügen“ |
| `sw.js` | Service Worker, macht das Spiel offline spielbar |
| `icons/` | App-Icons (192, 512, maskable, Apple) und `icon.svg` als Quelle |
| `og.jpg` | Vorschaubild für Messenger, 1200 × 630 |

## Hochladen

Alle Dateien in ein Verzeichnis legen, `index.html` muss unter `/` erreichbar sein. Beispiel für Caddy:

```
stellwerk.thssn.dev {
	root * /var/www/stellwerk
	encode zstd gzip
	file_server
	header /sw.js Cache-Control "no-cache"
	header / Cache-Control "no-cache"
}
```

**Adresse anpassen:** In `index.html` steht `https://stellwerk.thssn.dev/` an drei Stellen im `<head>` (`canonical`, `og:url`, `og:image`). Wenn das Spiel woanders liegt, dort ändern, sonst zeigt die Linkvorschau kein Bild.

**Neue Fassung ausliefern:** In `sw.js` die Nummer in `CACHE = 'stellwerk-v1'` erhöhen, wenn sich Icons oder Manifest ändern. Die `index.html` selbst wird immer zuerst aus dem Netz geholt und nur ohne Netz aus dem Speicher.

## Rangliste in PocketBase einrichten

Das Spiel spricht `https://api.thssn.dev` an, Collection `stellwerk_daily`. Beides steht als Konstante an einer Stelle in `index.html` (`API`, `SAMMLUNG`, `SORT`). Solange die Collection fehlt, zeigt das Spiel „Die Rangliste ist noch nicht eingerichtet“ und läuft sonst normal.

Collection `stellwerk_daily` (Typ Base):

| Feld | Typ | Einstellungen |
|---|---|---|
| `date` | Text | Pflicht, Muster `^\d{4}-\d{2}-\d{2}$` |
| `username` | Text | Pflicht, 2 bis 20 Zeichen |
| `fahrten` | Zahl | Pflicht, ganzzahlig, 1 bis 999 |
| `verlauf` | Text | optional, Muster `^[KFATG]+$`, höchstens 999 Zeichen |
| `client_id` | Text | Pflicht, **hidden**, 8 bis 64 Zeichen |
| `created` | Autodate | bei Erstellung (legt PocketBase meist selbst an) |

- **Unique Index** auf (`date`, `client_id`): ein Eintrag pro Gerät und Tag.
- Zusätzlich sinnvoll: Index auf (`date`, `fahrten`).
- **Regeln:** List, View und Create öffentlich (leere Regel), Update und Delete gesperrt.

`verlauf` enthält je Fahrt einen Buchstaben: `K` Zusammenstoß oder Baustelle, `F` falscher Bahnhof, `A` abgebrochen, `T` Tipp, `G` gelöst. `fahrten` ist die Länge davon.

Was das Spiel abruft:

```
POST /api/collections/stellwerk_daily/records
     {"date":"2026-12-12","username":"…","fahrten":3,"verlauf":"KTG","client_id":"…"}

GET  /api/collections/stellwerk_daily/records?perPage=10&sort=fahrten,created
     &fields=id,username,fahrten&filter=date='2026-12-12'

GET  /api/collections/stellwerk_daily/records?perPage=1&fields=id
     &filter=date='2026-12-12' && fahrten<3        (eigener Platz = totalItems + 1)
```

Verhalten wie bei Funkloch:

- Beim Start keine Anfragen. Gelesen wird erst beim Öffnen der Rangliste, geschrieben nur beim Klick auf „Eintragen“.
- Top 10 plus eigener Platz („Platz X von Y“), gleiche Fahrtenzahl = gleicher Platz.
- Der Tagesschlüssel richtet sich nach `Europe/Berlin`.
- Nur der Tagesplan wird eingetragen, kein freies Spiel, kein Archiv, keine Lernpläne.
- Namen werden immer als Text ausgegeben, nie als HTML.
- Bei Netz- oder Serverfehlern erscheint eine kurze Meldung, das Spiel läuft weiter.

Die Fahrtenzahl kommt vom Gerät und wird nicht serverseitig geprüft. Wer will, kann also schummeln, wie bei den anderen Spielen auch.

**Datenschutz:** Das Spiel nennt beim Eintragen, was gespeichert wird (Name, Fahrten, Datum, zufällige Gerätekennung, Name öffentlich). Einen eigenen Datenschutztext und ein Impressum hat es noch nicht. Die Texte aus den anderen Spielen passen hier genauso.

## Zum Ausprobieren

- `?nacht=1` erzwingt den Nachtmodus, `?nacht=2` die Dämmerung, `?nacht=0` den Tag.
- Die Lernpläne starten beim ersten Besuch und unten in „So geht's“ noch einmal.
- Spielstand liegt im Browser unter dem Schlüssel `stellwerk.v2`. Löschen setzt alles zurück.
