# Mobilni automehaničar BG — Admin 1.0

Samostalna statička veb aplikacija, kompatibilna sa javnim sajtom V8. Nema potrebe da menjate javni sajt pre korišćenja. Aplikacija čita postojeće radove iz galerija.html i automatski ažurira galerija.html i index.html (tri najnovija rada), uz dodavanje novih slika u media/. Sve se objavljuje jednim Git commitom.

## Postavljanje
1. Postavite javni sajt V8 (sa prethodnim slikama i JS fajlovima) u GitHub repozitorijum, u koren grane koju GitHub Pages objavljuje.
2. Postavite index.html, style.css i app.js iz ovog ZIP-a u drugi repozitorijum. U Settings > Pages izaberite Deploy from a branch, odgovarajuću granu i /(root). Otvorite dobijenu HTTPS adresu.
3. Ako imate ovlašćenje za uređivanje javnog repozitorijuma, na GitHubu napravite fine-grained personal access token ograničen na taj repozitorijum sa Contents: Read and write. Token unesite samo u sopstvenu proverenu admin aplikaciju, nikad u kod, chat ili commit. Token se drži samo u memoriji otvorene stranice; ponovno učitavanje ga uklanja. Za organizacione repozitorijume može biti potrebno odobrenje administratora.
4. Unesite vlasnika, naziv javnog repozitorijuma, granu (npr. main) i token. Grana mora dozvoljavati direktne upise. Aplikacija očekuje postojeći V8 sajt u korenu, ne /docs.
5. Dodajte ili izmenite rad i kliknite Objavi na sajtu. GitHub Pages deploy mora biti podešen i uspešan da bi izmene bile vidljive.

## Napomene
- Nema posebnog servera, baze ili OAuth prijave. GitHub token je autorizacija za upis. Sam admin HTML nije tajan; nikad ne stavljajte token u njega.
- Postojeće slike se ne prenose ponovo. Nove slike se kompresuju u WebP do 1600px. Prva slika je naslovna. Uklanjanje rada ne briše stare slike iz repozitorijuma.
- Pregled postojećih slika preko raw.githubusercontent.com namenjen je javnom repozitorijumu. Za privatni repozitorijum slike mogu biti nedostupne u pregledu.
- Ako drugi korisnik promeni granu tokom sesije, ponovo se povežite da biste izbegli prepisivanje promena.
- V1 uređuje radove i galeriju, ne usluge, cenovnik ili kontakt. Nije izvršen stvarni GitHub upload niti testiranje u pregledaču.
