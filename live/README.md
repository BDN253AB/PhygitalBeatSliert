# PhygitalBeatSliert Live

![PhygitalBeatSliert Live](thumb.jpg)

Een tekstloze jam-machine. Vier genres lopen tegelijk door en blijven doordenderen tot jij het eind kiest. Onderweg draai, schuif, sleep en teken je aan alles wat je hoort. Daarna bewaar je de jam als mp3.

Alle klanken worden live in de browser gesynthetiseerd; er wordt geen bestaande audio gebruikt.

**Spelen:** https://bdn253ab.github.io/PhygitalBeatSliert/live/

Dit is de live-versie van [PhygitalBeatSliert](../README.md), de bouwer waarin je een nummer van begin tot eind opbouwt: https://bdn253ab.github.io/PhygitalBeatSliert/

## Snel beginnen

1. Druk op het **groene driehoekje**. De jam begint klein, met een paar intro-klanken, en de opname loopt meteen mee. De rest zet je zelf aan, zo bouw je op.
2. Tik op een **bel** om van genre te wisselen, of op losse **vormen** om genres te mengen.
3. Druk op de **finishvlag** als het klaar is. Daarna kun je luisteren, de **mp3** bewaren of opnieuw beginnen.

De allereerste keer wijst een gloeidruppel de weg: wat je aan kunt zetten (alles met kriebelende haartjes) en hoe je het bijstelt. Doe je het na, dan gaat hij door naar het volgende.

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
| Lippen | stem |

- **Tik op een vorm:** aan. Nog een keer tikken op een gekozen vorm: uit.
- **Sleep een stukje of scroll:** omhoog is harder, opzij is scherper.
- **Sleep hem ver weg:** op een andere vorm geeft hij zijn ritme door, in het niets gaat hij uit.

Er kunnen drie kicks tegelijk spelen één bas en één stem. De bas bepaalt de toonsoort.

## De grote ring

De ring hoort bij de vorm die je hebt gekozen; een draad laat zien welke dat is.

- **Puntjes buitenom:** het ritme, zestien stappen. Tik of veeg ze aan en uit, scroll om te verschuiven.
- **Wit knopje:** de toonhoogte.
- **Midden:** live meespelen. Wat je tikt, komt meteen in het ritme.
- **Vier schuiven:** volume, karakter, filter en ruimte.
- **Drie losse vondsten** links van de ring: kant-en-klare ritmes. Tik erop en de gekozen vorm krijgt dat ritme, nog een tik zet het terug. Slepen op een andere vorm kan ook.

### Zelf een melodie tekenen

Kies een maantje en de ring wordt een tekenvlak.

- Sleep rondom: één rondje is één maat. Naar buiten is hoger, door het midden is stil.
- Op dezelfde hoogte doortrekken geeft een lange toon.
- Tik op een noot om hem weg te halen.
- Tik in het midden voor een ander deuntje. Er zijn er zes per genre, en je laatste eigen tekening blijft ertussen staan.

### De stemmen

Tik op de lippen in een bel en hij begint, op de maat en in de toon van het akkoord. Na elke regel houdt hij twee maten zijn mond. De teksten zijn verzonnen en lekker overdreven.

- **Downtempo:** een zweverige ademcoach met een koor ("voel je lever").
- **Reggaeton:** een echte mannenstem in het Spaans, strak in de autotune, met geroep van zijn maten ("mami, tu queso", "como un burro", "tusi tusi tusi", "coño coño").
  Dit is de enige stem die niet is uitgerekend: de zinnetjes in `zanger.js` zijn ingesproken door vrije AI-stemmen ([Piper](https://huggingface.co/rhasspy/piper-voices): `es_ES-davefx`, CC0, en `es_MX-ald`, Unlicense). De machine zet ze zelf op toon en op de maat.
- **Schranz:** een rave-MC en een brullende meute (pils, SOS, insane, one two three, cocaine).
- **Drill:** een mompelende MC (zibberdezibbiet, alla smegmet) met uitroepen uit de hoek.

Met de ring knip je zijn zang in stukjes: een puntje uit is daar stil. Tik in het midden voor de volgende regel. Toonhoogte en karakter veranderen vanaf het volgende stukje.

## De beesten-versie

[beesten.html](https://bdn253ab.github.io/PhygitalBeatSliert/live/beesten.html) is dezelfde machine, maar in de mond wisselen de teksten af met beestgeluiden. Elke tik op de mond geeft de volgende: tekst, beest, tekst, beest. Elk genre heeft twee beesten.

| Genre | Eerste | Tweede |
| --- | --- | --- |
| Downtempo | kikkervijver | walvis |
| Reggaeton | papegaai die fluit en krast | praatbas, een snaar met lippen |
| Schranz | monster | wolf en hyena |
| Drill | heliumkoor | boerende borrelpot |

De beesten zijn helemaal uitgerekend, er zit geen opname in. Elk wezen maakt op zijn eigen manier geluid, en wat een toonhoogte heeft valt in het akkoord.

## De dreun

De grote gelaagde knop onder begin en eind (toets **T**). Eén tik en hij staat aan, nog een tik en hij gaat uit; allebei op de eerstvolgende maat.

- Vlak ervoor valt alles even stil, dan klapt hij erin.
- Hij vervangt de gewone bas door een diepe sub, met een dreunend loopje van het genre: grommende buis, toeter, hoover of donkere klok.
- Elke vierde maat ratelt het loopje omhoog.
- Staat er geen kick aan, dan neemt hij er zelf een mee.
- Zolang hij aanstaat, springt het publiek onderin beeld mee.

Buiten een jam laat een tik één maat horen.

## Knoppen om vast te houden

| Knop | Toets | Wat hij doet |
| --- | --- | --- |
| Kegel | Q | bouwt op zolang je vasthoudt, loslaten is de klap |
| Rups | W | hakt de beat in steeds kleinere stukjes |
| Gat | E | slokt de drums op |
| Mond | R | de stem van het leidende genre doet één regel; vasthouden is blijven zingen |

Linksboven zit het tempo, rechtsboven hoe rauw het klinkt.

Andere toetsen: **spatie** is begin en eind, **1 t/m 4** kiest een genre.

## Zien wat je hoort

- Raak een knop aan en er loopt licht naar alles waar hij op werkt. De rest raakt onscherp.
- Hard is groot, scherp is stekelig, een dicht filter is wazig, een open filter is dun en korrelig, galm geeft schimmen.
- Bovenin groeit per maat een gekleurde kraal. Het sterretje staat op één minuut; dan is ook de ring om de finishvlag rond. Je mag gewoon doorgaan.

## Begin, eind en opnieuw

- **Driehoekje tijdens het spelen:** een verse opname die weer klein begint, met een paar intro-klanken van het genre waar je in zit. Je bijstellingen blijven staan.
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
| `stem.js` | de spraakmaker, alle teksten en de autotune |
| `zanger.js` | de ingesproken zinnetjes voor de reggaeton-zanger |
| `beesten.html`, `stem-beesten.js` | de versie met beestgeluiden |
| `lens.js` | onscherpte, ruis, zoom en vervorming (WebGL) |
| `opname.js` | neemt de eindmix op |
| `mp3-werker.js` | maakt tijdens het spelen al de mp3 (192 kbps, stereo) |
| `lamejs.js` | de mp3-bibliotheek |

De klanken en vormen komen uit `bouwer.js`. Pas je ze daar aan, dan veranderen ze hier mee.

## Met dank aan

[lamejs](https://github.com/zhuker/lamejs) 1.2.7, gebaseerd op [LAME](https://lame.sourceforge.net), onder de LGPL. Ongewijzigd meegeleverd; zie [lamejs-LICENSE.txt](lamejs-LICENSE.txt).
