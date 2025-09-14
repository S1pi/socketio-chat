# Socket.IO Chat -sovellus

## 🚀 Ominaisuudet

- **Reaaliaikainen viestintä** - Välitön viestin toimitus WebSocket-yhteyden kautta
- **Useita chat-huoneita** - Liity eri huoneisiin (Lobby, Sports, Movies, Games)
- **Mukautetut nimimerkit** - Aseta ja vaihda nimeä - Oletuksena luo "User-(random numeroarvo)"
- **Huoneiden vaihtaminen** - Voit vaihdella sujuvasti eri huoneiden välillä
- **Järjestelmäilmoitukset** - Saat ilmoituksen kun käyttäjät liittyvät/poistuvat huoneista
- **Responsiivinen design** - Suunniteltu tietokoneelle mutta myös mobiiliresponsiivisuus
- **Moderni käyttöliittymä** - Customoitu käyttöliittymä.
- **Älykäs vieritys** - Automaattinen vieritys uusiin viesteihin + "vieritä alas" -painike nuolella
- **Viestihistoria** - Viestit säilyvät näkyvissä sivun päivitykseen asti

## 📁 Projektin rakenne

```
socketio-chat/
├── public/
│   ├── index.html          # Pääasiallinen HTML-tiedosto (CSS Myös)
│   └── client.js           # Client-puolen JavaScript
├── server.js               # Express-serveri ja Socket.IO-logiikka
├── package.json            # Riippuvuudet ja skriptit
└── README.md
```

## 📸 Kuvakaappaukset

### Pääasiallinen chat-käyttöliittymä

![Chat Interface](screenshots/chat-interface.png)
_Moderni chat-käyttöliittymä sivupalkin säätimillä ja viestialueella_

### Huoneen valinta

![Room Selection](screenshots/room-selection.png)
_Helppo huoneenvaihto visuaalisella palautteella_

### Mobiiliresponsiivisuus

![Mobile View](screenshots/mobile-view.png)
_Responsiivinen design joka toimii mobiililaitteilla_

## 🔧 Tekninen toteutus

### Socket.IO-tapahtumat

**Client → Server:**

- `setNickname` - Aseta käyttäjän näyttönimi
- `joinRoom` - Liity tiettyyn chat-huoneeseen
- `chatMsg` - Lähetä chat-viesti

**Server → Client:**

- `message` - Tervetuloviesti
- `systemMessage` - Huoneeseen liittymis-/poistumisviestit
- `chatMsg` - Lähetä chat-viestejä

### Keskeiset toteutusratkaisut

- **Huoneiden hallinta**: Käyttäjät sijoitetaan automaattisesti huoneisiin Socket.IO:n `join()` ja `leave()` -metodeilla
- **Viestien lähetys**: Viestit lähetetään vain saman huoneen käyttäjille käyttäen `io.to(room).emit()`
- **Käyttäjätila**: Nimimerkki ja nykyinen huone tallennetaan `socket.data`:aan
- **Syötteen validointi**: Viestit ja nimimerkit puhdistetaan ja rajoitetaan pituudeltaan
- **XSS-suojaus**: Toteutettu minimaalinen XSS-suojaus innerHTML varten
- **Responsiivinen vieritys**: Automaattinen vieritys kun tulee uusi chatti/ilmoitus jos käyttäjä on valmiiksi alimassa viestissä. Muuten sivulle ilmestyy vieritä alas nappi josta pääsee uusimpaan viestiin.

## Socket.IO Namespacet vs. Huoneet

Namespacet Socket.IO:ssa on tapa jakaa sovelluksen logiikka yhden jaetun yhteyden yli. Ne toimivat erillisinä kommunikaatiokanavina samalla serverillä.
Perjaatteessa voi luoda esim Admin Keskustelupalstan sekä perus keskustelupalstan.

```javascript
// Server-puolen namespace-luonti
const chatNamespace = io.of("/chat");
const gameNamespace = io.of("/games");

// Erilliset tapahtumankäsittelijät kullekin namespacelle
chatNamespace.on("connection", (socket) => {
  // Chat-spesifinen logiikka
});

gameNamespace.on("connection", (socket) => {
  // Peli-spesifinen logiikka
});
```

### Namespacet vs. Roomit - Keskeiset erot

| Ominaisuus       | Namespacet                            | Roomit                                           |
| ---------------- | ------------------------------------- | ------------------------------------------------ |
| **Tarkoitus**    | Erottaa sovelluksen logiikka          | Ryhmitellä käyttäjiä saman namespacen sisällä    |
| **Yhteys**       | Erilliset socket-yhteydet             | Yksi yhteys, useita ryhmiä                       |
| **Eristys**      | Täydellinen tapahtumien erottelu      | Jaetut tapahtumat, suodatettu huoneen mukaan     |
| **Käyttötapaus** | Eri sovelluksen osat                  | Käyttäjien ryhmittely saman ominaisuuden sisällä |
| **Suorituskyky** | Korkeampi overhead (useita yhteyksiä) | Matalampi overhead (sama yhteys)                 |

### Kuinka Namespacet voisivat parantaa tätä Chat-sovellusta

#### 1. **Ominaisuuksien erottelu**

```javascript
// Erota chat ja admin-toiminnallisuus
const chatSpace = io.of("/chat"); // Tavalliset käyttäjät
const adminSpace = io.of("/admin"); // Ylläpitäjät
const gameSpace = io.of("/games"); // Mini-pelit chatin sisällä
```

#### 2. **Pääsynhallinta**

```javascript
// Admin-namespace autentikoinnilla
const adminNamespace = io.of("/admin");
adminNamespace.use((socket, next) => {
  if (socket.handshake.auth.isAdmin) {
    next();
  } else {
    next(new Error("Admin-oikeudet vaaditaan"));
  }
});
```

### Milloin käyttää mitäkin?

**Käytä Roomeja kun:**

- Ryhmittelet käyttäjiä saman ominaisuuden sisällä
- Kaikilla käyttäjillä on samanlaiset oikeudet
- Haluat tehokasta lähetystä alaryhmille
- Rakennat chat-huoneita, pelilobbyja tai aihekanavia

**Käytä Namespaceja kun:**

- Sinulla on selvästi erilaisia ominaisuuksia
- Erilaiset autentikointivaatimukset
- Haluat eristää sovelluksen eri osat

**Namespaceja** olisi hyödyllistä käyttää jos haluttaisiin lisätä täysin erillisiä ominaisuuksia kuten:

- `/chat` - Tavallinen chat (nykyinen toiminnallisuus)
- `/admin` - Admin-paneeli erilaisilla tapahtumilla
- `/games` - Mini-pelit erillisellä logiikalla
- `/private` - Yksityisviestijärjestelmä
