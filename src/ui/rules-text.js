// Nach den Turnierregeln des AStA der Universität Bremen:
// https://www.asta.uni-bremen.de/spielregelnturnier/
export const RULES = [
    { title: 'Die höchste Zahl beginnt', text: 'Vor dem Spiel würfeln alle einmal. Wer die höchste Augenzahl hat, eröffnet die Partie.' },
    { title: 'Drei Würfe für den Einstieg', text: 'Du darfst dreimal würfeln, solange keine deiner Figuren im Spielkreis steht und dort noch vorrücken kann. Auch die Zielfelder gehören zum Spielkreis.' },
    { title: 'Keine 6? Weiter geht’s', text: 'Fällt in drei Würfen keine 6, ist die nächste Person an der Reihe.' },
    { title: 'Mit der 6 raus', duty: true, text: 'Bei einer 6 muss eine Figur aus der Ecke auf das eigene Startfeld. Nur Schlagen geht vor (Regel 10).' },
    { title: 'Startfeld frei machen', duty: true, text: 'Solange noch Figuren in der Ecke warten, muss das Startfeld sofort wieder geräumt werden. Nur Schlagen geht vor (Regel 10).' },
    { title: 'Ein Wurf im Spiel', text: 'Sobald eine deiner Figuren vorrücken kann, würfelst du nur noch einmal. Mit welcher Figur du ziehst, entscheidest du.' },
    { title: 'Die 6 schenkt einen Wurf', text: 'Nach einer 6 würfelst du noch einmal. Den zweiten Wurf darfst du mit einer anderen Figur ziehen, wenn Regel 4 und 5 es zulassen.' },
    { title: 'Zugpflicht', duty: true, text: 'Jede gewürfelte Zahl muss gezogen werden. Nur wenn keine deiner Figuren ziehen kann, verfällt der Wurf.' },
    { title: 'Überspringen erlaubt', text: 'Eigene und fremde Figuren werden übersprungen, ihre Felder zählen mit. Auf jedem Feld darf nur eine Figur stehen.' },
    { title: 'Schlagen ist oberste Pflicht', duty: true, text: 'Triffst du genau auf eine gegnerische Figur, muss sie zurück in ihre Ecke. Bei mehreren Möglichkeiten wählst du. Doppelte Pflicht geht vor, etwa wenn der Gegner auf deinem Startfeld steht.' },
    { title: 'Schlagen vergessen?', text: 'Am Tisch muss die eigene Figur dann zurück in die Ecke. Hier passiert das nicht: Das Spiel bietet nur erlaubte Züge an.' },
    { title: 'Berührt, geführt', text: 'Wer eine Figur anfasst, muss mit ihr ziehen.' },
    { title: 'Pflichtzug versäumt', text: 'Am Tisch wird der Zug ungültig, die Figur bleibt stehen und die nächste Person ist dran. Auch darauf achtet hier das Spiel.' },
    { title: 'Augengenau ins Ziel', duty: true, text: 'Nach einer vollen Runde rückt die Figur mit genau passender Zahl in die Zielfelder ein. Eigene Figuren dürfen dort nicht übersprungen werden.' },
    { title: 'Figuren bleiben stehen', text: 'Wer Figuren mutwillig umwirft, scheidet sofort aus. Ärgern ist erlaubt, Randalieren nicht.' },
    { title: 'Vier im Ziel gewinnen', text: 'Wer zuerst alle vier Figuren auf den eigenen Zielfeldern hat, gewinnt.' }
];
