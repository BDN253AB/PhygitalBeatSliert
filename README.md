# PhygitalBeatSliert

![PhygitalBeatSliert](thumb.jpg)

Een tekstloze, phygital nummer-bouwer. Vormen zweven als een sterrenstelsel rond een sliert van glazen cellen; sleep ze erin en ze worden samen een elektronisch nummer. Alle klanken worden live in de browser gesynthetiseerd, er wordt geen bestaande audio gebruikt.

**Spelen:** https://bdn253ab.github.io/PhygitalBeatSliert/

## Wat je kunt doen

- **Vormen erin slepen.** Klikken start nooit het nummer; dat doen de speelknop, het beeldje aan het begin en de tijdlijn.
   Tik op een zwevende vorm voor een andere variant van dat geluid (andere kleur en klank, zelfde soort).
- **Uitrekken of vasthouden** maakt een vorm groter en harder; omlaag slepen of knijpen maakt hem kleiner. Weggooien in de ruimte haalt hem eruit.
- **Vier genres** met elk een eigen wereld en lijn: downtempo (organisch en rollend: handtrom, schudders, fluit, getokkelde akkoorden; UV-paars en rood, bliksem-zigzag), reggaeton (geel en rood, parelsnoer), schranz (snoeiharde treintechno, fluorgroen en roze, laser) en drill (ijzig cyaan, lint). Wisselen speelt gewoon door.
- **Diepte**: een sub en warm breed bed eronder voor een vol, volwassen geluid.
- **Melodie**: een korte, hoge lijn met per genre een eigen klank (bel, pluck, acid, glijdend). In schranz wordt de climax een denderende trein.
- **Een bel weghalen**: middelste muisknop op de bel, of sleep de bel ver omhoog of omlaag van de sliert af (ook op de telefoon).
- **Een volwassen groove**: metalige hats die open/dicht spelen, bekkens, toms, stemhapjes en elke 4e maat een fill. In drill stotterende hat-rolls, in reggaeton güiro, timbales en een autotune-achtige lead (de zij-slider maakt hem soepel of hard knippend).
- **Live meespelen** tijdens het afspelen, in de lege ruimte: tik = kick, veeg = snare of bas, vasthouden = break, schudden = terugspoelen. Alles op de maat.
- **Overgangen**: schuif een cel over de vorige heen voor een kortere, punchier overgang.
- **Zoet ↔ rauw**: de lichtstreep rechts verandert het karakter van het hele nummer.
- **Climax bouwen** met de wervelkegel (spanning).
- **Tijdlijn** onderaan: klik of sleep om naar een plek te springen.
- **Bewaren**: tik op het flesje om een versie te bewaren; houd het vast om je bewaarde versies te zien. De discobal neemt staand (telefoonformaat) op vanaf waar je bent; tijdens het opnemen kun je blijven tweaken en van genre wisselen. Bij stoppen kies je: bewaren of weggooien.
- **Stem** (de mond): zegt of zingt 'smegmet', helemaal gesynthetiseerd. Per genre anders: autotune-sprong bij reggaeton, laag gegrom bij drill, robot-kreet met stotter bij schranz, gefluisterd in de galm bij downtempo. Tikken = andere voordracht, groter = vaker.
- **Schoon afspelen** (de lens naast pauze en terug-naar-begin): de zwevende vormen verdwijnen en het nummer speelt met de lijn mee, zonder op te nemen. Vormen in de bellen kun je nog groter/kleiner maken of eruit slepen. Nog eens tikken = vormen terug.
- **Komeet** linksboven laadt een voorbeeldnummer. Daarna verschijnen vier eitjes: kort, medium, lang en blanco (leeg). Elk voorbeeld begint meteen met een haakje en heeft opbouw, climax en verrassingen (een tel stilte voor de klap, een schijn-drop, halftempo, een tape-stop, een finale een toon hoger). Rustige bellen zijn laag en smal, volle bellen hoog.

Uitleg in de app: druk op **H**, of tik op een telefoon 5× rechtsonder en houd de laatste vast.

## Draaien

Gewoon `index.html` openen in een browser, of via GitHub Pages. Geen build-stap, geen afhankelijkheden.

## Live (map `live/`)

![PhygitalBeatSliert Live](live/thumb.jpg)

Een aparte machine naast de bouwer, met dezelfde vormen en klanken: https://bdn253ab.github.io/PhygitalBeatSliert/live/

Vier genres lopen door tot je op stop en finish drukt; daarna kun je de jam als mp3 bewaren. Vijf keer tikken op een lege plek toont de uitleg. Alles over de bediening staat in de [README van de live-versie](live/README.md).

De mp3 wordt gemaakt met [lamejs](https://github.com/zhuker/lamejs) 1.2.7, gebaseerd op [LAME](https://lame.sourceforge.net) (LGPL, zie `live/lamejs-LICENSE.txt`). Het bestand is ongewijzigd.
