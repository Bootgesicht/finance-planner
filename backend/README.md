# Finance Planner Backend

Spring Boot, Java 17, Maven und SQLite. Die REST-API läuft standardmäßig unter
`http://localhost:8080` und erfordert eine Anmeldung mit serverseitiger Session.

## Lokal starten und Datenbank auswählen

Aus dem Projekt-Root:

```powershell
.\backend\mvnw.cmd -f backend\pom.xml spring-boot:run
```

Aus `backend`:

```powershell
.\mvnw.cmd spring-boot:run
```

Beide Startweisen verwenden dieselbe vorhandene Datei `<Projekt-Root>/database/finance.db`.
`DatabaseLocation` ermittelt den Projekt-Root anhand von `backend/pom.xml` und
`frontend/package.json`; der JDBC-Pfad wird einmal beim Erzeugen von `DatabaseConnection`
absolut aufgelöst. Fehlt die Standarddatei oder ist kein Projekt-Root auffindbar,
bricht der Start mit einer verständlichen Fehlermeldung ab. Es gibt keinen Fallback
auf eine zweite Datenbank und keine automatische Erstellung einer leeren Standarddatei.

`application.properties` liest `app.database.url` aus `FINANCE_PLANNER_DATABASE_URL`.
Eine explizite URL hat Vorrang, auch bei Starts außerhalb des Checkouts:

```powershell
$env:FINANCE_PLANNER_DATABASE_URL = 'jdbc:sqlite:C:/FinancePlannerData/demo.db'
.\backend\mvnw.cmd -f backend\pom.xml spring-boot:run
```

Alternativ kann `app.database.url` als Spring-Property gesetzt werden. Relative Datei-URLs
werden immer zum Projekt-Root aufgelöst. Die früher ausgelieferte Einstellung
`jdbc:sqlite:../database/finance.db` bleibt aus Kompatibilitätsgründen ausdrücklich auf
`<Projekt-Root>/database/finance.db` abgebildet. Für andere externe Datenbanken eine
absolute URL verwenden. Absolute SQLite-`file:/...`-URIs, JDBC-Queryoptionen und explizite
In-Memory-URLs bleiben möglich; mehrdeutige relative `file:`-URIs werden abgewiesen.

Die Datenbank muss das bestehende Basisschema enthalten. Die inkrementelle Migration
erstellt keine neue Haushaltsdatenbank aus dem Nichts. Eine explizite Test-URL darf eine
temporäre Datei erzeugen; Tests bereiten deren Schema selbst vor.

## Zuständigkeiten

- `controller`: HTTP-Routen, Request-/Response-Mapping und Session-Kontext.
- `service`: Eingabeprüfung und fachliche Regeln, etwa aktive Zuordnungen für neue
  Einträge, geschütztes Löschen sowie die Trennung von Sparen und Ausgaben.
- `repository`: parametrisierte SQL-Abfragen und Zeilen-Mapping. Datenbankfehler
  werden als `RepositoryException` an die zentrale HTTP-Fehlerbehandlung weitergereicht.
- `EntryRepository`: CRUD, historische Suche, letzte Einträge und gemeinsame Domain-Zeilenabfragen.
- `DescriptionSuggestionRepository`: ausschließlich normalisierte Beschreibungssuche,
  Häufigkeits-/Datumsranking und Auswahl einer aktiven Kategorie-/Subkategoriekombination.
- `AnalyticsRepository` / `AnalyticsService`: SQL-Aggregation sowie fachliche Aufbereitung.
  Archivierte Zuordnungen bleiben in historischen Auswertungen enthalten; `SAVING`
  wird weiterhin getrennt von `EXPENSE` gerechnet.
- `dto`: öffentliche Request-/Response-Formate. User-Auditwerte werden beim Schreiben
  aus der angemeldeten Session ermittelt; Clients bestimmen sie nicht selbst.

Jede Verbindung aktiviert Foreign Keys und wartet bei kurzen SQLite-Schreibkonflikten
mit dem vom JDBC-Treiber vorgesehenen Timeout. Die JDBC-Option `busy_timeout`
legt die Wartezeit bei Bedarf in Millisekunden fest.
`DatabaseMigration` ergänzt Archiv- und Auditspalten sowie
Benutzer und Indizes idempotent in einer Transaktion. Bei Fehlern wird die gesamte
Migration zurückgerollt. Bestehende Datensätze und historische NULL-Auditwerte bleiben erhalten.

Eintragswrites prüfen aktive Zuordnungen zusätzlich innerhalb des SQL-Schreibvorgangs.
Ein bestehender Eintrag darf seine archivierte Zuordnung behalten. Kategorie- und
Subkategorielöschungen prüfen Abhängigkeiten ebenfalls direkt im DELETE, damit ein
zwischenzeitlich hinzugekommener Eintrag nicht eine frühere Vorprüfung überholt.

## Anmeldung und Konfiguration

Die lokale Initialisierung von `jonas` und `annina` verwendet die Umgebungsvariablen
`FINANCE_PLANNER_JONAS_PASSWORD` und `FINANCE_PLANNER_ANNINA_PASSWORD`. Vorhandene
Passworthashes werden nie überschrieben. Passwörter gehören weder in Properties
noch in Versionskontrolle. Weitere Hinweise zu Session, CSRF, Frontend-Origin und
lokalem Start stehen in der [Projekt-README](../README.md).

`FINANCE_PLANNER_FRONTEND_ORIGIN` erlaubt genau den vertrauenswürdigen Frontend-Origin.
`FINANCE_PLANNER_SECURE_COOKIES` steuert über `app.security.secure-cookies` gemeinsam
Session- und CSRF-Cookies; lokal über HTTP bleibt der Standard `false`.

## Prüfungen

Im Verzeichnis `backend`:

```powershell
mvn test
mvn package
```

Repositorytests verwenden ausschließlich temporäre SQLite-Dateien; Spring-Integrationstests
überschreiben `app.database.url` explizit mit einer isolierten Datenbank. Niemals Tests
oder Smoke-Tests gegen `database/finance.db` starten.
