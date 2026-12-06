# Javni sistemi pod lupom

Radna zbirka dokumentovanih problema sa informacionim sistemima u javnom sektoru Srbije. Vremenska linija obuhvata uređene zapise sa javnim izvorima. Brojevi na grafikonu odnose se na sadržaj ove zbirke.

## Podaci

- `data/dogadjaji.json` sadrži jedan zapis po događaju ili dokumentovanom problemu. Polje `datum` ima preciznost koju podržava izvor i prihvata godinu, mesec ili dan u ISO formatu. Polja `vrsta` i `posledica` beleže različite aspekte istog događaja. Polje `potvrda` opisuje ko potkrepljuje tvrdnju ili šta je sporno.
- `data/izvori.json` sadrži javne izvore. Događaj upućuje na njih preko identifikatora u polju `izvori`. `objavljeno` je datum objave ako je utvrđen.
- `data/excel-indeks.json` čuva brojeve redova, ćelije i godine objave za 401 forumski link. Godina u ovom indeksu potiče iz kolone B Excel tabele. Red 403 ima godinu, a ćelija u koloni A nema evidentiranu hipervezu.
- `data/otvorene-teme.json` sadrži pregled Excel redova koji još nemaju dosije. Svaki red ima poreklo, dostupnost izvorne teme, nalaz i podatak koji nedostaje. Povezani redovi čuvaju sopstvene nalaze i brojeve, uz oznaku „Ponovljen naslov“ ili „Mogući duplikat“.
- `redovi` u zapisu događaja upućuju na Excel redove prepoznate po naslovu. Oznaka `nov` znači da u naslovima nije pronađen isti događaj. Oznake `moguće poklapanje` i `verovatno poklapanje` traže dodatnu proveru. Evidencija u data/provera-tema.json pokriva pokušaje otvaranja svih 401 linkova. Status dostupnosti odnosi se na rezultat čitanja tog dana. Odluka o uključivanju zavisi od toga da li javni izvor potkrepljuje konkretan događaj. Pretraga je obuhvatila i naslove preostalih 380 tema. Teme bez dovoljne potvrde ostaju u lokalnoj istraživačkoj evidenciji.

## Prikaz

Klik na traku u grafikonu uključuje filter za tu vrednost, a ponovni klik ga uklanja. Ostali filteri se primenjuju istovremeno. Kartice vremenske linije otvaraju opis i izvore.

U mapi i tabeli posledica površina kruga prati broj različitih URL-ova u izabranoj grupi. Brojanje zanemaruje protokol, oznaku `www`, sidra i uobičajene parametre za praćenje. Medijske objave i potvrđeno povezane forumske teme ulaze u zbir. Više objava može da prenosi isto saopštenje, pa broj predstavlja dokumentovanost slučaja i ne meri broj nezavisnih potvrda ili visinu štete.

Otvori `index.html` direktno sa diska za lokalni pregled. Posle izmene JSON podataka pokreni `node osvezi-lokalne-podatke.cjs` da osvežiš kopiju za lokalni prikaz.

Stranica može da se servira i preko statičkog HTTP hostinga, gde učitava podatke iz direktorijuma `data/`. Putanje su relativne i rade i kada je GitHub Pages projekat u poddirektorijumu domena.

## Doprinos i licenca

Novi slučajevi i ispravke su dobrodošli. U [GitHub prijavi](https://github.com/IT-Srbija-Org/it-izazovi/issues/new) navedi instituciju, datum, opis, dokumentovane posledice i javne izvore.

Izvorni kod projekta je pod [MIT licencom](./LICENSE). Priložene biblioteke imaju sopstvene licence, uključujući [D3](./vendor/LICENSE). Prava na sadržaj citiranih izvora pripadaju njihovim nosiocima.
