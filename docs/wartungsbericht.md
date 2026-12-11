# Wartungsbericht · Finance Planner · 12. Dezember 2026

## A. Audit

Ausgangspunkt war der Arbeitsbaum einschließlich der vorhandenen Beschreibungs-Vorschläge und ihrer responsiven Positionierung. Die Baseline bestand vor den Änderungen aus 69 erfolgreichen Backend-Tests, 55 erfolgreichen Frontend-Tests und einem sauberen ESLint-Lauf.

| Bereich | Priorität | Beobachtung und Konsequenz |
|---|---|---|
| Backend | Hoch | Das Personen-Repository fing SQL-Fehler ab und lieferte leere Ergebnisse oder scheinbar erfolgreiche Schreibzugriffe. Der Aufrufer konnte einen Fehler nicht von einem regulären Ergebnis unterscheiden. |
| Frontend | Hoch | Beim Sammelspeichern wurden mehrere Buchungen einzeln bestätigt. Nach einem Teilfehler blieben auch bestätigte Zeilen im Formular. Ein erneuter Klick konnte sie nochmals buchen. |
| Frontend | Mittel | Verspätete Antworten konnten neuere Filter, den aktuellen Analytics-Zeitraum oder den Inhalt eines anderen Verwaltungsdialogs überschreiben. Auf der Startseite sah ein Ladefehler wie eine leere Historie aus. |
| Datenbank | Hoch | Die Migration führte ihre Schemaänderungen einzeln aus. Ein später Fehler ließ eine teilweise migrierte Datei zurück. Der Datenbankpfad hing außerdem vom Startverzeichnis ab. |
| Security | Hoch, falls Zugangsdaten verwendet wurden | Der frühere, in Git gespeicherte Launcher enthält zwei wörtliche Bootstrap-Passwortzuweisungen. Die Arbeitskopie verwendete bei Beginn bereits eine lokal ignorierte Datei. Ob die früheren Werte gültig sind oder weitergegeben wurden, ist unbekannt. |
| Tests | Mittel | Die Suite deckte die fachlichen Hauptpfade ab. Teilbestätigungen, überholte Antworten, ein Migrationsabbruch und das Verhalten bei Repositoryfehlern waren unzureichend abgesichert. |
| Konfiguration | Mittel | Backend-Anleitung und wirksamer SQLite-Pfad widersprachen sich. Beide Cookie-Arten konnten bei direkter Property-Konfiguration unterschiedliche Secure-Werte erhalten. |
| Wartbarkeit | Niedrig | Starter-Dateien und leere Komponenten hatten keine Aufrufer. Mehrere API-Module wiederholten die JSON-Request-Konfiguration. In den Auswertungen gab es mehrere Varianten der Zahlenformatierung. |

## B. Refactoring

- **Datenzugriff.** Alle Repositories verwenden weiterhin eine gemeinsame Verbindungsstelle. Die Datenbankposition wird einmal aufgelöst. Die bestehenden Migrationen laufen gemeinsam in einer Transaktion. Fehler im Personen- und Analytics-Datenzugriff werden bis zur API weitergereicht.
- **Gleichzeitige Änderungen.** Beim Anlegen und Umordnen einer Buchung prüft die Schreibanweisung die zugehörigen Stammdaten selbst. Eine unveränderte historische Zuordnung bleibt zulässig. Beim geschützten Löschen berücksichtigt das DELETE auch Abhängigkeiten, die seit der Löschvorschau hinzugekommen sind. Konflikte werden dem Aufrufer gemeldet.
- **Eintragserfassung.** Der Formularzustand und das Sammelspeichern liegen in `useEntryDrafts`. Formularwerte werden für Anlage und Bearbeitung gemeinsam in einen Request umgewandelt. Während des Speicherns ist die Eingabe gesperrt. Bestätigte Zeilen werden nach einem Teilfehler aus den Entwürfen entfernt. Die Browserkonsole erhält keine Buchungslisten mit Beträgen und Notizen mehr.
- **Listen und Auswertungen.** Filter und Bearbeitungstabelle sind eigene Komponenten. Die Verwaltung kapselt Umbenennen und Löschfolgen in Dialogen mit eigenem Lebenszyklus. Die Analytics-Seite koordiniert Zeitraum und Navigation. `useAnalyticsData` lädt Zeitraumauswertung und Langzeitdaten unabhängig. Wiederkehrende Auswertungsabschnitte und Zahlenformate sind gemeinsam nutzbar.
- **API und Fehler.** Der Frontend-Client setzt für JSON-Requests Header und Body an einer Stelle. Die Ressourcenmodule wählen weiterhin URL und HTTP-Methode. Fehlerhafte Eingaben und Datenbankfehler erhalten eine definierte öffentliche Fehlermeldung. Technische Diagnosen verbleiben im Backend.
- **Bereinigung.** Nicht referenzierte Starter-Assets, Template-CSS, leere Komponenten und der unbenutzte Frontend-Wrapper für das Laden aller Einträge wurden entfernt. Im Backend entfielen interne Methoden ohne Aufrufer, etwa der zweite Pfad zum Anlegen einer Person und redundante Varianten von Leseabfragen. Die HTTP-Leseschnittstellen bleiben für bestehende Clients erhalten. Aus den Testabhängigkeiten entfielen `spring-security-test` und `@testing-library/user-event`. Die Tests für den Security-Filter und die Session verwenden weiterhin die Anwendungskonfiguration.

## C. Security

Spring Security schützt die Fachendpunkte mit der vorhandenen Serversitzung. BCrypt bleibt für die Passwortprüfung zuständig. Beim Login wechselt die ID einer bestehenden Sitzung, der SecurityContext wird gespeichert und das alte CSRF-Cookie gelöscht. Der Browser holt das neue Token für Änderungen. Beim Logout invalidiert der Server die Sitzung. Der Client verwirft nach der Bestätigung sein Token und kann die Abmeldung auch abschließen, wenn die nächste Netzwerkanfrage scheitert.

Die öffentlichen Benutzerantworten enthalten ID, Benutzername und Anzeigename. Die Liste aktiver Benutzer liest nur diese Spalten. Zusätzlich ist der Passwort-Hash im internen Modell von der JSON-Ausgabe ausgeschlossen. Die Audit-IDs kommen aus der authentifizierten Sitzung. Das Update-SQL setzt ausschließlich die Bearbeiter-ID und lässt die ursprüngliche Ersteller-ID einschließlich historischer NULL-Werte bestehen.

Die erlaubte Frontend-Origin wird als einzelner HTTP(S)-Origin geprüft. Session- und CSRF-Cookie nutzen HttpOnly, SameSite=Lax und denselben konfigurierbaren Secure-Schalter. Der Launcher lädt eine vorhandene lokale Secrets-Datei für den Backendstart und entfernt beide Bootstrap-Variablen vor dem Start des Frontend-Prozesses. Git ignoriert auch lokale Umgebungsdateien und SQLite-Journaldateien.

**Offener Zugangsdatenbefund.** Falls die im alten Launcher hinterlegten Werte für echte Konten verwendet wurden, müssen die betroffenen Passwörter rotiert werden. Bestehende BCrypt-Hashes werden durch eine Änderung der Startvariablen absichtlich nicht ersetzt. Verteilung oder Bereinigung früherer Git-Kopien muss der Eigentümer gegebenenfalls koordinieren. Die Produktivdatei wurde für die Überprüfung der Zugangsdaten nicht geöffnet.

## D. Fachliches Verhalten

- **Anmeldung und Haushalt.** Jonas und Annina arbeiten im selben Haushalt. Die Sitzung übersteht das Neuladen der Seite. Das Personenfeld einer Buchung bezeichnet weiterhin die finanzielle Zuordnung. Ersteller und letzter Bearbeiter ergeben sich aus dem jeweils angemeldeten Benutzer. Die Startseite und die Eintragsfilter können weiterhin nach Ersteller einschränken.
- **Buchungen.** Anlegen, Bearbeiten und Löschen verwenden die vorhandenen Routen. Freitext, Vorschläge aus der gemeinsamen Historie, die Übernahme aktiver Kategorie-/Subkategorie-Paare und anschließende manuelle Änderungen bleiben verfügbar. Die bisherige Reihenfolge und Obergrenze der Vorschläge bleiben erhalten.
- **Stammdaten.** Personen, Kategorien und Subkategorien lassen sich weiterhin verwalten. Archivierte Zuordnungen verschwinden aus der Neuauswahl, bleiben in historischen Einträgen, Filtern und Auswertungen sichtbar und lassen sich reaktivieren. Abhängige Stammdaten sind vor dem endgültigen Löschen geschützt.
- **Auswertungen und Navigation.** Die Übersichten, Monatswerte und langfristigen Trends verwenden die bestehende Backend-Berechnung. Ausgaben und Sparen werden weiterhin anhand des Kategorietyps getrennt. Die Abschnittsnavigation, Chart.js-Diagramme und Bootstrap-Layouts bleiben erhalten.

## E. Tests und Builds

| Prüfung | Abschlussstand |
|---|---|
| Backend · `mvn verify` | 95 Tests erfolgreich, keine Fehler, keine übersprungenen Tests. Das ausführbare Spring-Boot-JAR wurde gebaut. Vorher 69 Tests. |
| Frontend · `npm test` | 77 Tests in 15 Dateien erfolgreich. Vorher 55 Tests. |
| Frontend · `npm run lint` und `npm run build` | ESLint erfolgreich. Der Produktionsbuild gelang mit dem Größenhinweis aus Abschnitt G. |
| Live-HTTP-Test des gebauten JARs | Zehn Prüfgruppen mit eigener SQLite-Datei und synthetischen Konten erfolgreich. Anonymer Zugriff ergab 401, ein Schreibversuch ohne CSRF-Header 403 und das Löschen verwendeter Stammdaten 409. |
| Produktionsbuild im Edge-Browser | Zehn Prüfgruppen gegen das laufende JAR erfolgreich. Keine unbehandelten JavaScript-Fehler. Responsive Prüfung bei 1440 × 1000, 1280 × 720 und 390 × 844 Pixeln. |
| Änderungen · `git diff --check` | Arbeitskopie und bereits gestagte Änderungen separat auf Whitespace-Fehler geprüft. |

Neue Regressionstests decken unter anderem den Rollback einer unvollständigen Migration, historische NULL-Zeitstempel, Schreibkonflikte mit archivierten Zuordnungen, nicht bestätigte Teilmengen, überholte Such- und Dialogantworten, nicht lesbare Serverantworten sowie den CSRF- und Sitzungswechsel ab. Repositorytests arbeiten auf temporären Dateien. Der Spring-Integrationstest setzt sowohl die Datenbank-URL als auch die Zugangsdaten seiner Testbenutzer explizit.

Der Live-HTTP-Test hat Kategorie, Subkategorie und Buchung über die API angelegt. Nach Archivierung durfte eine bestehende Zuordnung beim Bearbeiten erhalten bleiben. Eine neue Buchung mit dieser Zuordnung wurde abgewiesen. Nach Reaktivierung war die Hierarchie wieder auswählbar. Anninas Änderung erhielt Jonas als Ersteller. Anschließend ließen sich die Testbuchung und die nun unbenutzten Stammdaten löschen. Nach dem Logout war die API wieder geschützt.

Im Browser blieben Jonas’ Sitzung und `/auth/me` nach dem Neuladen erhalten. Geprüft wurden Vorschlagsauswahl, manuelles Überschreiben der Kategorie, Speichern per Schaltfläche, Anninas Bearbeitung, der Wechsel zwischen „Von mir eingetragen“ und „Alle“, Archivieren und der historische Kategoriefilter. Die synthetische Jahresauswertung ergab 1.000 € Einnahmen, 152 € Ausgaben und 200 € Sparen. Die Trenddaten ergaben dieselben Einnahmen und Ausgaben. Bei zehn Formularzeilen öffnete die Vorschlagsliste am unteren Bildschirmrand in allen drei Fenstergrößen nach oben. Der aktive Vorschlag blieb bei Tastaturnavigation sichtbar und die Seite behielt beim Öffnen und bei den Pfeiltasten ihre Scrollposition.

Beide Live-Tests nutzten getrennte synthetische SQLite-Dateien und lokale Testserver. Die Server wurden anschließend beendet. Die SHA-256-Prüfsumme von `database/finance.db` war vor und nach der gesamten Wartung identisch.

## F. Zuständigkeiten vor und nach der Wartung

Gerundete Dateigrößen einschließlich Leerzeilen. Entscheidend für die Aufteilung war, welche Teile unabhängig voneinander angepasst und geprüft werden können.

| Datei | Vorher | Nachher |
|---|---|---|
| `EntryRepository.java` | Rund 520 Zeilen für CRUD, historische Suche, Mapping und die eigenständige Vorschlagsabfrage | Rund 360 Zeilen für Buchungsdaten und Suche. `DescriptionSuggestionRepository` kapselt Präfixsuche, Ranking und Auswahl aktiver Zuordnungen in rund 115 Zeilen. |
| `DatabaseMigration.java` | Rund 100 Zeilen für einzelne Schemaoperationen ohne gemeinsame Commit-Grenze | Rund 110 Zeilen. Dieselben fachlichen Schritte laufen in definierter Reihenfolge mit Commit oder Rollback. `DatabaseLocation` klärt separat, welche Datei geöffnet wird. |
| `AnalyticsRepository.java` | Rund 330 Zeilen für fachlich unterschiedliche SQL-Aggregate | Rund 330 Zeilen. Die Aggregate bleiben gemeinsam auffindbar. Geändert wurde die Weitergabe von Datenbankfehlern. |
| `EntryCreatePage.jsx` | Rund 250 Zeilen für Stammdaten, Entwürfe, Validierung, Speichern und Formularansicht | Rund 90 Zeilen für Seite und Stammdaten. `useEntryDrafts` verwaltet Formularzeilen und Speicherergebnisse. Anlage und Bearbeitung teilen die Umwandlung in das API-Format. |
| `EntriesPage.jsx` | Rund 660 Zeilen mit Filtern, Bearbeitungszustand und Tabellen-JSX | Rund 230 Zeilen koordinieren Suche und Bearbeitung. `EntryFilters` enthält die Filterfelder und `EntriesTable` die Anzeige und Bearbeitung der Treffer. |
| `ManagementPage.jsx` | Rund 550 Zeilen einschließlich Löschvorschau, Umbenennen und zugehöriger Formularzustände | Rund 410 Zeilen für Stammdaten und Listen. Die beiden Dialoge in `MasterDataDialogs` besitzen ihren eigenen Zustand und die zugehörigen Prüfungen. |
| `AnalyticsPage.jsx` | Rund 520 Zeilen einschließlich Datenabruf, Zeitraumwahl und wiederholter Diagrammabschnitte | Rund 265 Zeilen für Zeitraumwahl, Darstellung und Navigation. `useAnalyticsData` koordiniert Requests. `AnalyticsBalanceSection` und `AnalyticsSummarySection` stellen Bilanz und Gruppierungen dar. |

## G. Verbleibende technische Schulden und mögliche spätere Verbesserungen

- **Unklare Speicherbestätigung.** Geht die Verbindung nach einem Commit und vor der Antwort verloren, kann die Oberfläche nicht sicher feststellen, ob eine Buchung angelegt wurde. Bestätigte Teilmengen werden korrekt behandelt. Eine Garantie über solche Verbindungsabbrüche hinweg würde ein serverseitiges Protokoll zur Wiederholung von Schreibzugriffen erfordern.
- **Geldbeträge.** Java verwendet weiterhin `double` und SQLite numerische Werte. Eine Umstellung auf ganzzahlige Cent-Beträge oder eine Dezimaldarstellung benötigt eine eigene Bestandsanalyse, Migration und Rundungsprüfung.
- **Datenwachstum.** Die Unicode-Präfixsuche normalisiert bestehende Beschreibungen beim Lesen. Die Übersicht lädt ungefiltert die gesamte Eintragsliste. Die Zeitraumanalyse stellt mehrere spezialisierte Anfragen. Bei wachsendem Bestand zuerst Laufzeiten und Speicherbedarf messen. Neue Indizes, Pagination oder eine zusammengefasste API würden eigene Kompatibilitätsentscheidungen erfordern.
- **Bestehendes Schema.** Der Start setzt eine vorbereitete Finance-Planner-Datenbank voraus. Die idempotenten Migrationen erweitern dieses Schema. Ein Installations- oder Wiederherstellungsverfahren für eine ganz leere Datenbank bleibt ein eigenständiges Vorhaben.
- **Gleichzeitige Bearbeitung.** Speichern zwei Personen Änderungen an derselben Buchung, gilt weiterhin die zuletzt gespeicherte Fassung. Bei Stammdaten-Namen läuft die Prüfung auf Duplikate über SQLite-`LOWER` und einen separaten Schreibzugriff. Für eine strengere Eindeutigkeitsregel wären Unicode-Normalisierung, vorhandene Namenskonflikte und eine kompatible Migration zu klären.
- **Größe des Frontends.** Vite meldet beim Produktionsbuild einen JavaScript-Chunk von rund 507 kB minimiert, rund 161 kB gzip-komprimiert. Ob sich das bedarfsweise Laden einzelner Seiten oder Diagramme lohnt, lässt sich an der späteren Netzwerkverbindung messen.

## H. Vor einem späteren Homelab- oder Remote-Betrieb

1. Verwendete Zugangsdaten rotieren, Zugriff auf Secrets und Datenbankdatei auf das Dienstkonto beschränken und die Ersteinrichtung separat vom laufenden Betrieb behandeln.
2. Netzwerkfreigabe bewusst begrenzen, einen tatsächlichen HTTPS-Endpunkt mit exakter Frontend-Origin einrichten und für beide Cookies `FINANCE_PLANNER_SECURE_COOKIES=true` prüfen. Session-Laufzeit und Abmeldung unter den gewählten Netzwerkbedingungen testen. [OWASP zu Sitzungen und Cookies](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
3. Konsistente SQLite-Sicherungen planen und eine Wiederherstellung auf einem anderen System mit historischen Einträgen, Benutzern und Analytics durchführen. SQLite dokumentiert dafür unter anderem die Online Backup API. [SQLite-Backupverfahren](https://www.sqlite.org/backup.html)
4. Vor externer Freigabe den tatsächlichen Zugangsweg, Grenzen für Login-Versuche, Protokollierung ohne Finanzdaten, Updates und Überwachung von Speicherplatz, Fehlern und Backups festlegen. Diese Punkte sind Betriebsempfehlungen.
