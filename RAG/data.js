// Wissensbasis der Demo. Alle Dokumente, Nummern und Werte sind frei erfunden.
// cause: verschleiss | aufbau | ausbruch | lager | thermik | null (Hintergrundwissen)
export const CAUSES = {
  verschleiss: 'Freiflächenverschleiß am Werkzeug',
  aufbau: 'Aufbauschneide durch zu dünnen Kühlschmierstoff',
  ausbruch: 'Schneidenausbruch',
  lager: 'Schaden am Spindellager',
  thermik: 'Wärmegang der Maschine',
};
export const DOCS = [
  // Fehlerkatalog
  ['FK-01', 'Fehlerkatalog', 'Freiflächenverschleiß an Wendeschneidplatten', 'verschleiss', 'Die Verschleißmarke an der Freifläche wächst langsam mit der Standzeit. Die Spindelleistung steigt stetig über viele Teile, weil die Schneide stumpf wird. Die Rauheit nimmt gleichmäßig zu. Nach einem Werkzeugwechsel fallen alle Werte auf den Ausgangswert zurück. Maßnahme: Werkzeug planmäßig vor Erreichen der Standzeitgrenze wechseln.'],
  ['FK-02', 'Fehlerkatalog', 'Aufbauschneide bei Aluminium', 'aufbau', 'Aluminium verschweißt mit der Schneidkante, bricht ab und baut sich neu auf. Typisch ist eine stark streuende Rauheit von Teil zu Teil und eine unruhige Spindelleistung. Häufigster Auslöser ist eine zu niedrige Konzentration des Kühlschmierstoffs. Maßnahme: Konzentration prüfen und nachdosieren, Schneide reinigen oder wechseln.'],
  ['FK-03', 'Fehlerkatalog', 'Schneidenausbruch', 'ausbruch', 'Ein Stück der Schneide bricht plötzlich aus. Die Schwingung springt von einem Teil auf das nächste und bleibt hoch. Rauheit und Leistung steigen im selben Moment sprunghaft. Maßnahme: Maschine stoppen, Werkzeug sofort wechseln, Teile seit dem Sprung sperren und prüfen.'],
  ['FK-04', 'Fehlerkatalog', 'Lagerschaden an der Hauptspindel', 'lager', 'Verschlissene Spindellager erzeugen eine stetig wachsende Schwingung. Entscheidendes Merkmal: Ein Werkzeugwechsel ändert nichts, die Schwingung bleibt auch mit neuem Werkzeug erhöht. Die Spindeltemperatur liegt oft leicht über normal. Maßnahme: Instandhaltung einschalten, Lagerzustand messen, Spindeltausch planen.'],
  ['FK-05', 'Fehlerkatalog', 'Wärmegang verändert den Bohrungsdurchmesser', 'thermik', 'Nach einem Kaltstart dehnt sich die Maschine aus. Der Durchmesser driftet zusammen mit der Spindeltemperatur und bleibt stehen, sobald die Maschine warm ist. Leistung, Schwingung und Rauheit bleiben unauffällig. Das Werkzeug ist in Ordnung. Maßnahme: Warmlaufprogramm fahren oder Temperaturkompensation prüfen.'],
  ['FK-06', 'Fehlerkatalog', 'Gratbildung an Kanten', null, 'Grat an Kanten und Bohrungsausläufen entsteht durch stumpfe Schneiden oder falschen Vorschub. Sichtprüfung an der Entgratstation. Maßnahme: Vorschub prüfen, Bürstwerkzeug kontrollieren.'],
  ['FK-07', 'Fehlerkatalog', 'Spannfehler durch Späne in der Vorrichtung', null, 'Späne unter der Auflage kippen das Bauteil. Ebenheit und Lage schwanken einzeln, ohne Trend. Maßnahme: Auflagen reinigen, Anlagekontrolle mit Druckluft prüfen.'],
  // 8D-Berichte
  ['8D-114', '8D-Bericht', 'Rauheit an der Dichtfläche außer Toleranz', 'verschleiss', 'Problem: Dichtfläche Zylinderkopf mit Rauheit über Grenzwert. Ursache: Planfräser über die Standzeit hinaus genutzt, Verschleißmarke 0,38 mm. Die Leistungsaufnahme war schon 60 Teile vorher stetig angestiegen. Abstellmaßnahme: Warnung bei steigender Spindelleistung, Wechselintervall verkürzt.'],
  ['8D-121', '8D-Bericht', 'Wechselnde Oberflächenqualität nach dem Wochenende', 'aufbau', 'Problem: Rauheit schwankt stark zwischen aufeinanderfolgenden Teilen. Ursache: Kühlschmierstoff war am Wochenende mit Wasser aufgefüllt worden, Konzentration nur 4 Prozent. Dadurch Materialaufbau an der Schneide. Abstellmaßnahme: Konzentration vor Schichtbeginn messen, Sollwert 8 Prozent.'],
  ['8D-127', '8D-Bericht', 'Riefen in der Lagergasse', 'ausbruch', 'Problem: tiefe Riefen ab einem bestimmten Teil. Ursache: Schneidplatte durch harten Einschluss im Guss gebrochen. Die Schwingung war im selben Takt schlagartig gestiegen. Abstellmaßnahme: Maschine stoppt bei Sprung im Schwingungssignal, 14 Teile nachgeprüft.'],
  ['8D-133', '8D-Bericht', 'Rattermarken trotz neuer Werkzeuge', 'lager', 'Problem: Rattermarken auf gefrästen Flächen. Drei Werkzeugwechsel brachten keine Besserung. Ursache: vorderes Spindellager verschlissen. Abstellmaßnahme: Spindel getauscht. Erkenntnis: Wenn die Schwingung den Wechsel übersteht, liegt es nicht am Werkzeug.'],
  ['8D-140', '8D-Bericht', 'Bohrungen zu groß am Montagmorgen', 'thermik', 'Problem: Durchmesser wandert in den ersten Stunden der Frühschicht nach oben. Ursache: Produktion ohne Warmlauf gestartet, Wärmeausdehnung der Spindel. Werkzeug wurde unnötig gewechselt. Abstellmaßnahme: Warmlauf von 20 Minuten nach Stillstand verpflichtend.'],
  ['8D-146', '8D-Bericht', 'Verwechslung von Rohteilen', null, 'Problem: Rohteile der falschen Variante eingelegt. Ursache: Behälter falsch gekennzeichnet. Abstellmaßnahme: Codeabfrage vor dem Spannen.'],
  ['8D-151', '8D-Bericht', 'Gewinde nicht lehrenhaltig', null, 'Problem: Gewinde M8 zu eng. Ursache: Gewindeformer am Ende der Standmenge. Abstellmaßnahme: Standmenge auf 4000 Gewinde begrenzt, Drehmoment überwacht.'],
  // Wartung und Instandhaltung
  ['WA-07', 'Wartung', 'Spindellager prüfen und bewerten', 'lager', 'Schwingung an der Spindelnase ohne Schnitt bei 6000 Umdrehungen messen. Über 2,8 mm/s Lager beobachten, über 4,5 mm/s Spindeltausch einplanen. Messung mit frisch gewechseltem Werkzeug wiederholen, um das Werkzeug als Ursache auszuschließen.'],
  ['WA-11', 'Wartung', 'Kühlschmierstoff messen und nachdosieren', 'aufbau', 'Konzentration mit dem Refraktometer täglich prüfen. Sollbereich 7 bis 10 Prozent. Unter 7 Prozent Konzentrat nachdosieren, nie nur Wasser nachfüllen. Zu geringe Konzentration fördert Aufbauschneiden an Aluminium und Korrosion.'],
  ['WA-14', 'Wartung', 'Warmlaufprogramm nach Stillstand', 'thermik', 'Nach mehr als vier Stunden Stillstand die Spindel 20 Minuten in Stufen warmfahren. Erst danach Maße freigeben. Ohne Warmlauf driftet der Durchmesser, bis die Temperatur stabil ist.'],
  ['WA-18', 'Wartung', 'Späneförderer reinigen', null, 'Späneförderer wöchentlich reinigen, Füllstand der Wanne kontrollieren, Filter der Hochdruckpumpe bei Druckabfall tauschen.'],
  ['WA-21', 'Wartung', 'Kegelaufnahme und Spannkraft prüfen', null, 'Spannkraft der Werkzeugaufnahme monatlich messen. Verschmutzte Kegel führen zu Rundlauffehlern. Kegel mit Wischer reinigen.'],
  // Arbeitsanweisungen
  ['AA-03', 'Arbeitsanweisung', 'Planfräser wechseln', 'verschleiss', 'Wechsel spätestens bei einer Verschleißmarke von 0,3 mm oder bei einem Leistungsanstieg von 20 Prozent gegenüber dem frischen Werkzeug. Neues Werkzeug voreinstellen, Standzähler zurücksetzen, erstes Teil messen.'],
  ['AA-05', 'Arbeitsanweisung', 'Vorgehen bei Werkzeugbruch', 'ausbruch', 'Bei schlagartig erhöhter Schwingung sofort Zyklusstopp. Werkzeug entnehmen und Schneide unter der Lupe prüfen. Alle Teile seit dem letzten guten Messwert sperren. Schichtleitung informieren.'],
  ['AA-09', 'Arbeitsanweisung', 'Teile sperren und nachprüfen', null, 'Verdächtige Teile rot kennzeichnen, in den Sperrbereich bringen und vollständig nachmessen. Freigabe nur durch die Qualitätssicherung.'],
  ['AA-12', 'Arbeitsanweisung', 'Rauheit messen', null, 'Messung mit Tastschnittgerät quer zur Bearbeitungsrichtung, Messstrecke 4 mm, drei Stellen je Dichtfläche. Grenzwert Ra 1,6 Mikrometer.'],
  ['AA-15', 'Arbeitsanweisung', 'Bohrungsdurchmesser messen', null, 'Messung mit dem Messdorn bei 20 Grad Bauteiltemperatur in zwei Ebenen. Toleranz plus minus 12 Mikrometer. Warme Teile vorher abkühlen lassen.'],
  // Werkzeugdaten
  ['WZ-210', 'Werkzeugdatenblatt', 'Planfräser 125 mm mit PKD-Schneiden', 'verschleiss', 'Für Aluminiumguss. Richtwert Standmenge 1200 Teile. Verschleiß zeigt sich zuerst an steigender Schnittleistung, danach an der Oberfläche. PKD ist hart, aber schlagempfindlich.'],
  ['WZ-224', 'Werkzeugdatenblatt', 'Feinbohrwerkzeug 32 mm', null, 'Einschneidig, nachstellbar in Schritten von 1 Mikrometer. Nur nachstellen, wenn die Maschine betriebswarm ist.'],
  ['WZ-231', 'Werkzeugdatenblatt', 'Spiralbohrer 6,8 mm mit Innenkühlung', null, 'Vollhartmetall, Kühldruck mindestens 40 bar. Ende der Standmenge am Vorschubkraftanstieg erkennbar.'],
  // Schichtbuch
  ['SB-1021', 'Schichtbuch', 'Frühschicht: Fräser wird lauter', 'verschleiss', 'Leistung am Planfräser seit gestern langsam höher, Oberfläche noch in Ordnung. Werkzeug hat fast 1100 Teile drauf. Nach dem Wechsel alles wieder normal.'],
  ['SB-1034', 'Schichtbuch', 'Spätschicht: Oberfläche mal gut, mal schlecht', 'aufbau', 'Rauheit springt hin und her. An der Schneide klebt Alu. Refraktometer zeigt 5 Prozent. Konzentrat nachgefüllt, nach einer Stunde wieder ruhig.'],
  ['SB-1047', 'Schichtbuch', 'Nachtschicht: Knall in der Maschine', 'ausbruch', 'Ein Schlag, danach Vibration deutlich höher. Platte am Fräser abgeplatzt. Werkzeug gewechselt, neun Teile gesperrt.'],
  ['SB-1052', 'Schichtbuch', 'Frühschicht: Maschine brummt weiter', 'lager', 'Neues Werkzeug eingesetzt, Vibration ist trotzdem geblieben. Brummen auch ohne Schnitt. Instandhaltung gerufen.'],
  ['SB-1060', 'Schichtbuch', 'Montag früh: Maß läuft weg', 'thermik', 'Bohrung wird von Teil zu Teil größer, nach gut einer Stunde stabil. Werkzeug sieht aus wie neu. Maschine war über das Wochenende aus.'],
  ['SB-1066', 'Schichtbuch', 'Spätschicht: Roboter bleibt stehen', null, 'Greifer meldet kein Teil. Sensor verschmutzt, gereinigt, läuft wieder. 25 Minuten Stillstand.'],
].map(([id, type, title, cause, text]) => ({ id, type, title, cause, text }));

// Testfragen für die Suche: von Hand formuliert, mit den Dokumenten, die passen.
export const QUERIES = [
  ['Vibration geht nach dem Werkzeugtausch nicht weg', ['FK-04', '8D-133', 'SB-1052', 'WA-07']],
  ['Fräser braucht immer mehr Strom', ['FK-01', '8D-114', 'SB-1021', 'WZ-210', 'AA-03']],
  ['Alu klebt an der Schneide', ['FK-02', 'SB-1034', '8D-121', 'WA-11']],
  ['Wie viel Prozent Konzentrat braucht die Emulsion?', ['WA-11', '8D-121']],
  ['plötzlicher Schlag, Platte kaputt', ['SB-1047', 'FK-03', '8D-127', 'AA-05']],
  ['Bohrung morgens zu groß', ['8D-140', 'SB-1060', 'FK-05', 'WA-14']],
  ['Maschine kalt gestartet', ['FK-05', 'WA-14', '8D-140', 'SB-1060']],
  ['Wann muss ich den Planfräser wechseln?', ['AA-03', 'FK-01', 'WZ-210']],
  ['Ab welcher Schwingung muss die Spindel getauscht werden?', ['WA-07', 'FK-04']],
  ['Oberfläche schwankt von Teil zu Teil', ['FK-02', '8D-121', 'SB-1034']],
  ['Was mache ich mit verdächtigen Teilen?', ['AA-09', 'AA-05']],
  ['Grenzwert Rauheit Dichtfläche', ['AA-12', '8D-114']],
  ['Rattermarken', ['8D-133']],
  ['Werkzeugbruch was tun', ['AA-05', 'FK-03', 'SB-1047']],
  ['Gewinde zu eng', ['8D-151']],
  ['Brummen ohne Schnitt', ['SB-1052', 'WA-07', 'FK-04']],
  ['Standmenge PKD Fräser Aluminium', ['WZ-210']],
  ['Toleranz Durchmesser Bohrung', ['AA-15']],
  ['Verschleißmarke zu groß', ['8D-114', 'AA-03', 'FK-01']],
  ['Späne unter dem Bauteil', ['FK-07']],
];
