# PhygitalBeatSliert Live

![PhygitalBeatSliert Live](thumb.jpg)

Een tekstloze jam-machine. Vier genres lopen tegelijk door en blijven doordenderen tot jij het eind kiest. Onderweg draai, schuif, sleep en teken je aan alles wat je hoort. Daarna bewaar je de jam als mp3.

Alle klanken worden live in de browser gesynthetiseerd; er wordt geen bestaande audio gebruikt.

**Spelen:** https://bdn253ab.github.io/PhygitalBeatSliert/live/

Dit is de live-versie van [PhygitalBeatSliert](../README.md), de bouwer waarin je een nummer van begin tot eind opbouwt: https://bdn253ab.github.io/PhygitalBeatSliert/

## Snel beginnen

1. Druk op het **groene driehoekje**. De jam begint met een klap.
2. Tik op een **bel** om van genre te wisselen, of op losse **vormen** om genres te mengen.
3. Druk op de **finishvlag** als het klaar is. Daarna kun je luisteren, de **mp3** bewaren of opnieuw beginnen.

## De vier bellen

Elke bel is een genre: downtempo, reggaeton, schranz en drill. Ze lopen gelijk op één klok. Wat oplicht, klinkt; wat wazig is, zwijgt.

- **Tik op een lege plek in een bel:** dat genre neemt het op de volgende maat over, met zijn eigen tempo.
- **Sleep een bel omhoog of omlaag:** het hele genre harder of zachter.

| Vorm | Geluid |
| --- | --- |
| Tandwiel | kick; harder is meer tandwielen |
| Lomp wiel met een gat | tweede kick, met een eigen klap en ritme |
| Golvende slang | bas |
| Bol van draad | hi-hat |
| Stekelige ster | klap of snare |
| Koraal | percussie |
| Ei | akkoorden |
| Maantje | melodie |

- **Tik op een vorm:** aan. Nog een keer tikken op een gekozen vorm: uit.
- **Sleep een stukje of scroll:** omhoog is harder, opzij is scherper.
- **Sleep hem ver weg:** op een andere vorm geeft hij zijn ritme door, in het niets gaat hij uit.

Er kunnen drie kicks tegelijk spelen en één bas. De bas bepaalt de toonsoort.

## De grote ring

De ring hoort bij de vorm die je hebt gekozen; een draad laat zien welke dat is.

- **Puntjes buitenom:** het ritme, zestien stappen. Tik of veeg ze aan en uit, scroll om te verschuiven.
- **Wit knopje:** de toonhoogte.
- **Midden:** live meespelen. Wat je tikt, komt meteen in het ritme.
- **Vier schuiven:** volume, karakter, filter en ruimte.
- **Drie losse vondsten:** kant-en-klare ritmes. Sleep ze op een vorm.

### Zelf een melodie tekenen

Kies een maantje en de ring wordt een tekenvlak.

- Sleep rondom: één rondje is één maat. Naar buiten is hoger, door het midden is stil.
- Op dezelfde hoogte doortrekken geeft een lange toon.
- Tik op een noot om hem weg te halen.
- Tik in het midden voor een ander deuntje. Er zijn er zes per genre, en je laatste eigen tekening blijft ertussen staan.

## Knoppen om vast te houden

| Knop | Toets | Wat hij doet |
| --- | --- | --- |
| Kegel | Q | bouwt op zolang je vasthoudt, loslaten is de klap |
| Rups | W | hakt de beat in steeds kleinere stukjes |
| Gat | E | slokt de drums op |
| Mond | R | zingt of roept 'smegmet', per genre anders (een tik is genoeg) |

Linksboven zit het tempo, rechtsboven hoe rauw het klinkt.

Andere toetsen: **spatie** is begin en eind, **1 t/m 4** kiest een genre.

## Zien wat je hoort

- Raak een knop aan en er loopt licht naar alles waar hij op werkt. De rest raakt onscherp.
- Hard is groot, scherp is stekelig, een dicht filter is wazig, een open filter is dun en korrelig, galm geeft schimmen.
- Bovenin groeit per maat een gekleurde kraal. Het sterretje staat op één minuut; dan is ook de ring om de finishvlag rond. Je mag gewoon doorgaan.

## Begin, eind en opnieuw

- **Driehoekje tijdens het spelen:** een verse opname met de mix die je nu hebt.
- **Krulpijltje:** een schone machine. Ook je eigen melodie gaat dan weg.
- **Rode stip:** je laatste opname. Breek je een jam af na meer dan 8 seconden, dan wordt die hier ook bewaard. Een nieuwe opname vervangt de vorige, en na verversen of sluiten van de pagina is hij weg.

Uitleg in de app: tik vijf keer snel op een lege plek.

## Draaien

Er is geen build-stap. De pagina gebruikt `bouwer.js` en `zaden.js` uit de map erboven, dus bewaar de mappen bij elkaar. Start een lokale server in de hoofdmap:

```
python -m http.server 8765
```

Open daarna http://localhost:8765/live/

| Bestand | Inhoud |
| --- | --- |
| `live.js` | de machine: geluid per vorm, ritme, beeld en bediening |
| `lens.js` | onscherpte, ruis, zoom en vervorming (WebGL) |
| `opname.js` | neemt de eindmix op |
| `mp3-werker.js` | maakt tijdens het spelen al de mp3 (192 kbps, stereo) |
| `lamejs.js` | de mp3-bibliotheek |

De klanken en vormen komen uit `bouwer.js`. Pas je ze daar aan, dan veranderen ze hier mee.

## Met dank aan

[lamejs](https://github.com/zhuker/lamejs) 1.2.7, gebaseerd op [LAME](https://lame.sourceforge.net), onder de LGPL. Ongewijzigd meegeleverd; zie [lamejs-LICENSE.txt](lamejs-LICENSE.txt).
