# Mobilni automehaničar BG — SiteStudio Fast CMS

SiteStudio je samostalna statička administratorska veb aplikacija za upravljanje galerijom radova i vizuelno uređivanje javnog sajta V8. Povezuje se direktno sa GitHub repozitorijumom, bez posebnog servera ili baze podataka. Izmene se objavljuju jednim Git commitom.

## Funkcionalnosti

### Galerija radova (početna kartica)

- Dodavanje, izmena, pretraga i brisanje radova.
- Stalni pregled rada sa desne strane, koji se osvežava tokom uređivanja naslova, opisa, kategorije, datuma i fotografija.
- Dodavanje više fotografija izborom fajlova ili prevlačenjem (Drag & Drop).
- Automatska kompresija JPG, PNG i WebP fotografija u WebP, do 1600 px po dužoj stranici.
- Promena redosleda fotografija; prva fotografija je naslovna.
- Automatsko ažuriranje `galerija.html` i tri najnovija rada u `index.html`.
- Brisanje nekorišćenih fotografija iz direktorijuma `media/` pri objavljivanju na GitHubu.

### Vizuelni CMS (druga kartica)

- Interaktivno uređivanje stranica: početna, usluge, cenovnik, o nama, galerija i kontakt.
- Uređivanje tekstova, slika, logotipa, linkova, boja, fontova i razmaka.
- Zamena slike prevlačenjem fajla, dodavanje blokova i stranica, pomeranje, dupliranje i uklanjanje elemenata.
- Uređivanje SEO naslova i meta opisa, sinhronizacija zaglavlja i podnožja.
- Prikaz za računar, tablet i telefon; poništavanje i ponavljanje izmena.
- Lokalno čuvanje projekta u JSON formatu, ponovno učitavanje projekta i izvoz sajta u ZIP arhivu.

### GitHub i optimizacija

- Zajednička GitHub prijava za obe kartice, uz opciono trajno pamćenje prijave i automatsko povezivanje.
- Prioritetno učitavanje početne stranice, galerije i CSS-a; ostale stranice učitavaju se pri otvaranju vizuelnog editora.
- Fotografije se učitavaju po potrebi, bez ugrađivanja kompletne biblioteke slika u CMS.
- Lokalno keširanje GitHub sadržaja preko IndexedDB, prema identifikatoru verzije fajla (SHA).
- Objavljivanje promenjenih fajlova i provera da li je grana promenjena tokom sesije.

## Struktura CMS-a

```text
admin/
├── index.html   # Korisnički interfejs
├── style.css    # Vizuelni dizajn
└── app.js       # Funkcionalnosti i GitHub integracija
```

Sva tri fajla moraju biti u istom direktorijumu.

## Postavljanje

1. Postavite javni sajt V8 u koren grane koju GitHub Pages objavljuje. CMS očekuje `index.html`, `galerija.html`, `css/style.css` i postojeću strukturu sajta, uključujući `media/` i `js/`.
2. Postavite tri CMS fajla u direktorijum `admin/` javnog repozitorijuma ili u koren zasebnog administratorskog repozitorijuma. **Ne zamenjujte `index.html` javnog sajta CMS fajlom.**
3. U Settings → Pages podesite Deploy from a branch, odgovarajuću granu i `/(root)`, ako koristite GitHub Pages iz korena grane. Otvorite HTTPS adresu CMS-a (sa `/admin/` na kraju ako je u poddirektorijumu).
4. U GitHub podešavanjima napravite fine-grained personal access token, ograničen na javni repozitorijum koji imate ovlašćenje da uređujete, sa dozvolom **Contents: Read and write**. Za organizacione repozitorijume može biti potrebno odobrenje administratora.
5. U CMS-u otvorite GitHub, unesite token i izaberite „Poveži i učitaj sajt“. Grana mora dozvoljavati direktne upise.

Podrazumevani podaci za povezivanje:

| Podešavanje | Vrednost |
| --- | --- |
| Vlasnik | `WolfSrb21` |
| Repozitorijum | `mobilni-automehanicar-bg` |
| Grana | `main` |
| GitHub token | Unosi ovlašćeni korisnik |

## Korišćenje i objavljivanje

1. Nakon povezivanja CMS učitava aktuelnu verziju sajta i prikazuje galeriju radova.
2. Za novi rad kliknite „Novi rad“, popunite podatke i dodajte najmanje jednu fotografiju. Pregled je stalno vidljiv desno.
3. Kliknite „Sačuvaj rad“ da biste izmene uneli u trenutni projekat. Za uređivanje ostalih stranica otvorite karticu „Vizuelni CMS“.
4. Kliknite „Objavi izmene na GitHubu“ u galeriji ili „Objavi na GitHubu“ u glavnoj traci. Proverite broj izmenjenih fajlova i fotografija predviđenih za brisanje, pa potvrdite objavu.
5. Nakon uspešnog GitHub Pages deploy-a izmene će biti vidljive na javnom sajtu.

**Sačuvaj rad nije isto što i objavljivanje.** Izmene ostaju u trenutnom projektu dok ih ne objavite; za nastavak rada kasnije koristite „Sačuvaj projekat“. Ponovno povezivanje učitava sadržaj repozitorijuma i može zameniti neobjavljene izmene.

## Brisanje radova i fotografija

Brisanjem rada uklanja se njegova kartica iz galerije i osvežavaju se najnoviji radovi na početnoj strani. Pri sledećoj GitHub objavi CMS identifikuje prethodno korišćene slike iz `media/` koje više nisu prisutne u galeriji i proverava njihove reference u stranicama i drugim podržanim tekstualnim fajlovima repozitorijuma. Slike sa pronađenim referencama ostaju sačuvane.

Provera je konzervativna i zasniva se na nazivima fajlova; nije garancija da će prepoznati sve dinamički generisane reference. Brisanje uklanja fajlove iz aktuelne verzije grane, ne iz istorije Git commitova.

## Pamćenje prijave i bezbednost

- Opcija za pamćenje GitHub prijave podrazumevano je uključena. Podaci i token čuvaju se u `localStorage` pregledača, bez šifrovanja, i koriste za automatsko povezivanje pri ponovnom otvaranju CMS-a.
- Koristite ovu opciju samo na pouzdanom uređaju i na proverenoj HTTPS adresi. Isključite je na deljenim računarima.
- Dugme „Odjavi se i zaboravi token“ uklanja zapamćenu prijavu. Po potrebi obrišite podatke sajta u pregledaču ili opozovite token na GitHubu.
- Nikada ne upisujte token u izvorni kod, README, commit ili poruku. Sam administratorski HTML nije tajan.
- Lokalni keš može ostati nakon odjave; na deljenom uređaju obrišite i podatke sajta. Token ograničite na potreban repozitorijum i dozvole.

## Napomene i rešavanje problema

- Za učitavanje udaljenih fotografija i sinhronizaciju potreban je internet. Pregled slika preko `raw.githubusercontent.com` namenjen je javnim repozitorijumima; privatne slike mogu biti nedostupne.
- Prvo povezivanje, kompletan izvoz projekta i provera referenci pri brisanju slika mogu trajati duže jer zahtevaju dodatno preuzimanje fajlova.
- Ako drugi korisnik promeni granu tokom sesije, sačuvajte lokalni projekat, ponovo učitajte repozitorijum i uskladite izmene pre objave.
- Vizuelni editor je namenjen postojećoj strukturi statičkog sajta V8. Originalni JavaScript sajta nije aktivan u vizuelnom prikazu; interaktivne funkcije javnog sajta proverite zasebno.
- JavaScript sintaksa i povezivanje tri CMS fajla prethodno su provereni. Kompletan funkcionalni test najnovije verzije u pregledaču, stvarno objavljivanje i brisanje na GitHubu nisu potvrđeni. Pre produkcijske upotrebe preporučuje se proba na testnoj grani.
