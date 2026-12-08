# TuneIn

TuneIn-Radiosender in Gladys: Durchsuchen Sie den öffentlichen Katalog, wählen Sie einen Sender und erhalten Sie die Stream-Adresse für Ihre Szenen. Der Dienst läuft online (Cloud), ohne Konto.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **TuneIn** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container startet: Die Integration erscheint in der Liste.

## Konfiguration

Es ist kein Konto nötig. Im Tab **Konfiguration** können Sie Ihre **Lieblingssender** mit ihrer TuneIn-ID (der Teil `sNNNN` in der Adresse der Senderseite, z. B. `s24896`) durch Kommas getrennt auflisten. Die Schaltfläche **TuneIn-Verbindung testen** prüft, ob TuneIn antwortet.

## Verwendung

Fügen Sie den **TuneIn**-Player aus den gefundenen Geräten zu Gladys hinzu. Im Musikbereich durchsuchen Sie den Katalog (zuerst Ihre Favoriten), suchen einen Sender und wählen ihn aus: Der Player zeigt Name, Slogan und Logo. Das Schreiben des Wiedergabestatus startet den letzten Sender (oder Ihren ersten Favoriten) oder hebt die Auswahl auf. TuneIn liefert nur den Stream: Um ihn zu hören, senden Sie die Stream-Adresse in einer Szene an einen Lautsprecher. Der Player wird jede Minute geprüft.

## Szenen und Dashboards

- **Auslöser „Sender nicht verfügbar“**: Der ausgewählte Sender antwortet nicht mehr. Variablen: `station_id`, `station_name`.
- **Aktion „Radiosender auswählen“**: nimmt eine Sender-ID (`s24896`) oder einen Suchbegriff; liefert `playing`, `station_id`, `station_name` und `stream_url`.
- **Aktion „Senderauswahl aufheben“**: liefert `stopped`.
- **Widget „TuneIn-Radio“**: der gewählte Sender und Schaltflächen für Ihre ersten vier Favoriten, dazu eine Stopp-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-tunein/issues).
