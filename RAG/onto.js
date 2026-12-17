// Ontologie der Motorlinie. Obere Ebene: Begriffe und ihre Beziehungen. Darunter: die konkreten Dinge der Linie, verknüpft über dieselben Beziehungen.
import { DOCS } from './docs.js';
export const CLASSES = [
  { id: 'Bauteil', many: 'Bauteile', text: 'Was gefertigt wird. Jedes Bauteil hat einen Werkstoff und Toleranzen.' },
  { id: 'Station', many: 'Stationen', text: 'Wo gefertigt wird. Eine Station führt genau einen Bearbeitungsschritt aus.' },
  { id: 'Messgröße', many: 'Messgrößen', text: 'Was Sensoren und Messmittel liefern. Jede Messgröße hat eine Einheit und oft einen Grenzwert.' },
  { id: 'Dokument', many: 'Dokumente', text: 'Wo das Wissen steht. Der Agent durchsucht genau diese Unterlagen.' },
  { id: 'Werkzeug', many: 'Werkzeuge', text: 'Womit Material abgetragen wird. Werkzeuge verschleißen und haben eine Standmenge.' },
  { id: 'Baugruppe', many: 'Baugruppen', text: 'Woraus eine Maschine besteht. Auch hier entstehen Fehler, nicht nur am Werkzeug.' },
  { id: 'Fehlerbild', many: 'Fehlerbilder', text: 'Was schiefgehen kann. Ein Fehlerbild erkennt man an seinem Muster in den Messgrößen.' },
  { id: 'Maßnahme', many: 'Maßnahmen', text: 'Was den Fehler behebt.' },
];
// Beziehung: Text in Leserichtung, Text rückwärts
export const P = { bearbeitet: ['bearbeitet', 'wird bearbeitet von'], nutzt: ['nutzt', 'wird genutzt von'], hat: ['besteht aus', 'gehört zu'], misst: ['liefert', 'kommt von'], an: ['tritt auf bei', 'kann zeigen'], sicht: ['zeigt sich in', 'verrät'], ort: ['entsteht an', 'kann haben'], behebt: ['behebt', 'wird behoben durch'], steht: ['beschreibt', 'steht in'] };
export const SCHEMA = [['Station', 'bearbeitet', 'Bauteil'], ['Station', 'nutzt', 'Werkzeug'], ['Station', 'hat', 'Baugruppe'], ['Station', 'misst', 'Messgröße'], ['Fehlerbild', 'sicht', 'Messgröße'], ['Fehlerbild', 'ort', 'Baugruppe'], ['Fehlerbild', 'ort', 'Werkzeug'], ['Maßnahme', 'behebt', 'Fehlerbild'], ['Dokument', 'steht', 'Fehlerbild'], ['Dokument', 'steht', 'Maßnahme']];
const N = [], R = [], add = (id, cls, name, text, data = [], o = {}) => N.push({ id, cls, parent: cls, name, text, data, ...o }), rel = (s, p, ...t) => t.forEach(o => R.push([s, p, o]));
add('kg', 'Bauteil', 'Kurbelgehäuse', 'Trägt die Zylinder. Dichtfläche fräsen, Zylinder feinbohren, danach honen.', [['Werkstoff', 'AlSi17Cu4Mg'], ['Rauheit', 'höchstens 1,6 µm'], ['Maßabweichung', 'höchstens 12 µm']]);
add('kw', 'Bauteil', 'Kurbelwelle', 'Macht aus dem Auf und Ab der Kolben eine Drehung. Ihre Lagerzapfen werden geschliffen.', [['Werkstoff', '42CrMo4'], ['Rauheit', 'höchstens 1,6 µm'], ['Maßabweichung', 'höchstens 12 µm']]);
const ST = [['s0', 'Fräsen', 'Macht die Dichtfläche am Motorblock eben.', 'kg', 'w0'], ['s1', 'Bohren', 'Bringt die Zylinder im Motorblock auf Maß.', 'kg', 'w1'], ['s2', 'Honen', 'Glättet die Zylinderwände mit feinen Kreuzriefen.', 'kg', 'w2'], ['s3', 'Schleifen', 'Schleift die Lagerzapfen der Kurbelwelle.', 'kw', 'w3']];
for (const [id, n, t, b, w] of ST) { add(id, 'Station', n, t); rel(id, 'bearbeitet', b); rel(id, 'nutzt', w); rel(id, 'misst', 'power', 'vib', 'ra', 'dia', 'temp', 'cool'); }
add('w0', 'Werkzeug', 'Schneidplatten', 'Zehn Schneiden aus polykristallinem Diamant am Planfräser, 125 mm Durchmesser.', [['Standmenge', 'rund 1200 Teile'], ['Wechsel', 'bei 0,3 mm Verschleißmarke']]);
add('w1', 'Werkzeug', 'Feinbohrschneide', 'Eine einzelne Schneide, in Schritten von 1 µm nachstellbar.', [['Nachstellen', 'nur bei warmer Maschine']]);
add('w2', 'Werkzeug', 'Honsteine', 'Sechs Steine mit Diamantkorn auf der Honahle.', [['Standmenge', 'rund 900 Teile je Satz'], ['Wechsel', 'immer alle sechs zusammen']]);
add('w3', 'Werkzeug', 'Schleifscheibe', 'CBN-Scheibe mit 500 mm Durchmesser.', [['Standmenge', 'rund 1500 Wellen'], ['Abrichten', 'alle 100 Wellen']]);
add('lager', 'Baugruppe', 'Spindellager', 'Führt die drehende Hauptspindel.', [['beobachten', 'ab 2,8 mm/s'], ['tauschen', 'ab 4,5 mm/s']]);
add('kegel', 'Baugruppe', 'Aufnahmekegel', 'Hält das Werkzeug in der Spindel. Schon ein Span lässt es schief laufen.');
add('spann', 'Baugruppe', 'Spannvorrichtung', 'Hält das Bauteil auf vier gehärteten Leisten fest.');
add('kss', 'Baugruppe', 'Kühlschmierstoff', 'Kühlt, schmiert und spült Späne weg.', [['Sollbereich', '7 bis 10 Prozent']]);
rel('s0', 'hat', 'lager', 'spann', 'kss'); rel('s1', 'hat', 'lager', 'kegel', 'spann', 'kss'); rel('s2', 'hat', 'spann', 'kss'); rel('s3', 'hat', 'lager', 'kss');
add('power', 'Messgröße', 'Spindelleistung', 'Wie viel Kraft die Maschine braucht. Steigt, wenn Werkzeuge stumpf werden.', [['Einheit', 'kW'], ['Grenzwert', '12']]);
add('vib', 'Messgröße', 'Schwingung', 'Wie stark die Maschine vibriert.', [['Einheit', 'mm/s'], ['Grenzwert', '4,5']]);
add('ra', 'Messgröße', 'Rauheit', 'Wie glatt die Fläche wird.', [['Einheit', 'µm'], ['Grenzwert', '1,6']]);
add('dia', 'Messgröße', 'Maßabweichung', 'Abstand vom Sollmaß.', [['Einheit', 'µm'], ['Grenzwert', '12']]);
add('temp', 'Messgröße', 'Spindeltemperatur', 'Wärme dehnt die Maschine und verschiebt das Maß.', [['Einheit', '°C']]);
add('cool', 'Messgröße', 'Konzentration', 'Anteil Konzentrat im Kühlschmierstoff.', [['Einheit', 'Prozent'], ['Sollbereich', '7 bis 10']]);
add('wechsel', 'Maßnahme', 'Werkzeug wechseln', 'Verschleißteil der Station erneuern und das erste Teil messen.');
add('a-lager', 'Maßnahme', 'Spindellager tauschen', 'Instandhaltung misst den Lagerzustand und tauscht.');
add('a-kss', 'Maßnahme', 'Kühlschmierstoff nachdosieren', 'Konzentrat nachfüllen, nie nur Wasser.');
add('a-warm', 'Maßnahme', 'Warmlauf fahren', 'Spindel 20 Minuten in Stufen warmfahren.');
add('a-spann', 'Maßnahme', 'Spannvorrichtung reinigen', 'Auflagen ausblasen, abwischen, Anlagekontrolle testen.');
add('a-kegel', 'Maßnahme', 'Aufnahmekegel reinigen', 'Werkzeug ausspannen, Kegel wischen, Rundlauf messen.');
// id, Name, Text, Muster, Stationen, entsteht an, Messgrößen, Maßnahme, weitere Dokumente
const F = [
  ['f01', 'FK-01', 'Schneidplatten verschlissen', 'Leistung und Rauheit steigen langsam und stetig.', ['s0'], 'w0', ['power', 'ra'], 'wechsel', ['8D-114', 'SB-1021', 'AA-03', 'WZ-210']],
  ['f03', 'FK-03', 'Schneide ausgebrochen', 'Schwingung springt von einem Teil auf das nächste und bleibt hoch.', ['s0'], 'w0', ['vib', 'ra', 'power'], 'wechsel', ['8D-127', 'SB-1047', 'AA-05']],
  ['f09', 'FK-09', 'Feinbohrschneide stumpf', 'Leistung steigt stetig, die Bohrungswand wird rauer.', ['s1'], 'w1', ['power', 'ra'], 'wechsel', ['SB-1070', 'WZ-224']],
  ['f10', 'FK-10', 'Honsteine abgenutzt', 'Leistung steigt stetig, die Zylinderwand wird zu rau.', ['s2'], 'w2', ['power', 'ra'], 'wechsel', ['8D-154', 'SB-1068', 'AA-14', 'WZ-240']],
  ['f11', 'FK-11', 'Schleifscheibe abgenutzt', 'Leistung steigt stetig, die Zapfen werden rauer.', ['s3'], 'w3', ['power', 'ra'], 'wechsel', ['8D-156', 'SB-1069', 'AA-16', 'WZ-246']],
  ['f02', 'FK-02', 'Aufbauschneide', 'Aluminium klebt an der Schneide. Rauheit streut, Leistung wird unruhig.', ['s0'], 'kss', ['ra', 'power', 'cool'], 'a-kss', ['8D-121', 'SB-1034', 'WA-11']],
  ['f12', 'FK-12', 'Stein oder Scheibe zugesetzt', 'Abrieb verstopft die Poren. Rauheit streut stark von Teil zu Teil.', ['s2', 's3'], 'kss', ['ra', 'power', 'cool'], 'a-kss', ['WA-11']],
  ['f04', 'FK-04', 'Lagerschaden', 'Schwingung wächst und bleibt auch mit neuem Werkzeug.', ['s0', 's3'], 'lager', ['vib', 'temp'], 'a-lager', ['8D-133', 'SB-1052', 'WA-07']],
  ['f05', 'FK-05', 'Wärmegang', 'Das Maß driftet zusammen mit der Temperatur, bis die Maschine warm ist.', ['s1', 's3'], 'lager', ['dia', 'temp'], 'a-warm', ['8D-140', 'SB-1060', 'WA-14']],
  ['f07', 'FK-07', 'Späne in der Vorrichtung', 'Das Maß springt bei einzelnen Teilen, ohne Trend.', ['s0', 's1', 's2'], 'spann', ['dia'], 'a-spann', ['8D-162', 'SB-1074', 'AA-17']],
  ['f08', 'FK-08', 'Aufnahmekegel verschmutzt', 'Schwingung und Maß springen genau mit einem Werkzeugwechsel.', ['s1'], 'kegel', ['vib', 'dia'], 'a-kegel', ['8D-158', 'SB-1071', 'WA-21']],
];
for (const [id, fk, n, t, s, o, m, a, d] of F) { add(id, 'Fehlerbild', n, t); rel(id, 'an', ...s); rel(id, 'ort', o); rel(id, 'sicht', ...m); rel(a, 'behebt', id); [fk, ...d].forEach(x => rel(x, 'steht', id)); }
const KIND = { 'Zeichnung': 'Zeichnungen', 'Fehlerkatalog': 'Fehlerkatalog', '8D-Bericht': '8D-Berichte', 'Werkzeugdatenblatt': 'Werkzeugdaten', 'Arbeitsanweisung': 'Arbeits­anweisungen', 'Wartung': 'Wartung', 'Schichtbuch': 'Schichtbuch' }, KT = { 'Zeichnung': 'Geometrie, Maße und Toleranzen.', 'Fehlerkatalog': 'Ein Blatt je Fehlerbild mit Merkmalen und Maßnahme.', '8D-Bericht': 'Abgeschlossene Fälle von früher, von der Ursache bis zur Lösung.', 'Werkzeugdatenblatt': 'Aufbau und Standmenge der Werkzeuge.', 'Arbeitsanweisung': 'Schritt für Schritt, was am Platz zu tun ist.', 'Wartung': 'Regelmäßige Prüfungen mit Grenzwerten.', 'Schichtbuch': 'Kurze Notizen aus den Schichten, in Alltagssprache.' };
for (const k in KIND) N.push({ id: 'd:' + k, cls: 'Dokument', parent: 'Dokument', name: KIND[k], text: KT[k], data: [], group: true });
for (const d of DOCS) N.push({ id: d.id, cls: 'Dokument', parent: 'd:' + d.type, name: d.title, text: '', data: [], doc: d.id });
const S = (d, ...t) => rel(d, 'steht', ...t);
S('ZB-08', 'kg'); S('ZB-10', 'kw'); S('ZB-03', 'kg'); S('ZB-06', 's0', 'lager'); S('ZB-05', 'w0'); S('ZB-09', 'w2'); S('ZB-07', 'spann'); S('WZ-210', 'w0'); S('WZ-224', 'w1'); S('WZ-240', 'w2'); S('WZ-246', 'w3'); S('AA-12', 'ra'); S('AA-15', 'dia'); S('AA-03', 'wechsel'); S('AA-14', 'wechsel'); S('AA-16', 'wechsel'); S('WA-07', 'lager', 'a-lager'); S('WA-11', 'kss', 'cool', 'a-kss'); S('WA-14', 'a-warm', 'temp'); S('AA-17', 'a-spann'); S('WA-21', 'kegel', 'a-kegel');
export const NODES = N, RELS = R;
// Ein gelöster Fall als Weg durch das Netz
const K = { verschleiss: ['f01', 'f09', 'f10', 'f11'], aufbau: ['f02', null, 'f12', 'f12'], ausbruch: ['f03'], lager: ['f04', null, null, 'f04'], thermik: [null, 'f05', null, 'f05'], spannung: ['f07', 'f07', 'f07'], kegel: [null, 'f08'] };
export const faultNode = (m, kind) => (K[kind] || [])[m] || null;
export const actNode = { werkzeug: 'wechsel', spindellager: 'a-lager', kuehlschmierstoff: 'a-kss', warmlauf: 'a-warm', spannvorrichtung: 'a-spann', aufnahmekegel: 'a-kegel' };
