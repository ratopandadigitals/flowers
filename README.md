# Bloomera

Point-line flowers drawn in the browser with WebGL. There is no build step
and no library to install. Open a page and the flowers grow.

## Pages

| Page | What it shows |
| --- | --- |
| `index.html` | Landing page: a live slideshow, bouquets by occasion, the ready-made scenes and a card form. English and Nepali. |
| `bouquet.html` | Bouquet builder. Pick up to 10 stems from 10 flowers, choose paper, ribbon and drawing style, write a card, then send it as a link or a picture. |
| `botanical-point-lines.html` | Seven single-flower scenes: lily, garden rose, red spider lily, sunflower, lavender, hydrangea and a mixed bouquet. |
| `tulip.html` | A field of tulips with butterflies. |
| `pinkblue.html` | A pink and blue lily garden with butterflies. |
| `sunset-bouquet.html` | A pink tulip bouquet at sunset, drawn as coloured letters. |
| `love-heart.html` | A solid, glossy 3D heart covered in raised letters: a large "I love you" and the same words in 37 languages, on the front and the back. Dots fly in to form it, then it turns and beats softly. |

## Run it locally

The pages load other files (such as `card.js` and `theme.css`), so open
them from a small local server, not from a file path.

### With Python

```bash
cd flowers
python3 -m http.server 8000
```

Open <http://localhost:8000> in your browser.

### With VS Code

1. Install [VS Code](https://code.visualstudio.com/) and the **Live Server** extension.
2. Open the project folder in VS Code.
3. Click **Go Live** in the bottom-right corner.

## Message card

Every scene has a card to write on: who it is for, the message and who it is from.
On phones, **Write a card** opens it.

- **What is it for?** starts from an occasion: a message and, in the builder, a bouquet. Words you wrote yourself are never replaced.
- **Handwriting** and **Sign by hand** change how the card is written. A drawn signature travels in the link.
- **Opens on** keeps the bud closed until that day. It is for fun: someone who reads the link can still find the words.
- **Finish and send** shows the finished picture.
- **Copy link** copies a link that shows a closed bud. A tap opens the live flowers, with a soft sound and the card beside them. It keeps the words and, where there is a choice, the flowers, paper, ribbon and drawing style.
- **Save picture** downloads a 1080 by 1350 PNG of the flowers with the card.
- **Print card** prints that picture with a QR code that opens the live flowers. The code only works once the site is online.

A link looks like this:

```
tulip.html#to=Sam&m=Happy%20birthday&from=Robin
```

While a card is being made the address also has `e=1`, so a refresh keeps the tools open.

## Preview picture

Chat apps show `share.jpg` when a link is shared, but only when the pages hold
its full address. Once the site is online, run this once and publish again:

```
node address.mjs https://your-address
```

## Maker, visit and visitor count

The settings are at the top of `maker.js`:

- `name` and `url`: who made the site. Shown in the footer, on opened cards and on saved pictures.
- `momo`: the donation page linked from finished cards. Empty hides it there. The footer has its own link in `index.html`.
- `wait`: the maker's site opens over the page for this many seconds, then closes by itself and shows the link. `0` turns it off. Saving the picture never waits.
- `stats`: a [GoatCounter](https://www.goatcounter.com) code. Empty means nothing is counted. Only the page name, the screen width, the site someone came from, and these steps are sent: card finished, maker visited, link copied, flowers opened, donation page opened. Card words and names are never sent.

## Drawing styles

Classic, Fine lines, Dots and Glow work on every flower. Sunset Tulips has the
first three. Love Heart is made of words and has none.

## Controls

| Page | Mouse and touch | Keyboard |
| --- | --- | --- |
| `bouquet.html` | Drag to orbit. Scroll to zoom. | None. Use the buttons and boxes at the side. |
| `botanical-point-lines.html` | Move the mouse to look around. Drag to orbit. Scroll or pinch to zoom. | `Space` pauses. Arrow keys change the flower. `1` to `7` picks a flower. |
| `tulip.html` | Drag to orbit. Scroll to zoom. | `Space` pauses. |
| `pinkblue.html` | Drag to orbit. Scroll to zoom. Click the scene to bring the butterflies to that spot. | None. |
| `sunset-bouquet.html` | None. | `Space` pauses. `R` restarts. |
| `love-heart.html` | Drag to orbit. Scroll to zoom. | `Space` pauses. `R` replays the intro. |

The bouquet page buttons:

- **Shuffle** fills the bouquet with random flowers.
- **Clear** removes every flower.
- **Paper** and **Ribbon** change the wrap and the tie. The page takes the colour of the ribbon.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Landing page: live slideshow, the six scenes and a card form. |
| `thumbs/*.jpg` | Screenshots of each scene, used as the landing page thumbnails. |
| `bouquet.html` | Bouquet builder: picker, 3D bouquet, wrap, ribbon, message card, save and share. |
| `botanical-point-lines.html` | The seven single-flower scenes. |
| `tulip.html` | Tulip scene. |
| `pinkblue.html` | Lily scene. |
| `sunset-bouquet.html` | Sunset tulip bouquet drawn as coloured letters. |
| `love-heart.html` | The 3D heart: its shape, the sheet of words wrapped over it, light and sparkles. |
| `theme.css` | Fonts and the colour of each scene. |
| `scene.css`, `scene.js` | Look and bottom controls of the scene pages. |
| `blossom.js` | Flower-shaped outlines. |
| `butterflies.js` | Butterflies drawn on a canvas above the 3D scene. |
| `styles.js` | The drawing styles. |
| `flowers.js` | How the Botanical Lines flowers are built. The builder uses them too. |
| `cards.js` | Occasions and their messages, handwriting, the signature and the opening sound. |
| `lang.js`, `ne.js` | Language switch, and the Nepali text. |
| `maker.js` | The maker's credit, the visit before the link, and the visitor count. |
| `qr.js` | Makes the QR code. |
| `link.js` | Makes and reads the links, long and short. |
| `f.html` | Opens a short link. |
| `functions/` | Saves and finds cards for short links. |
| `share.jpg`, `address.mjs` | Preview picture, and the script that sets its address. |
| `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` | The flower shown on browser tabs and phone home screens. |
| `card.js` | The card on every scene page: writing it, finishing it, and the page a shared link opens. |
| `cardDraw.js` | Draws the finished picture. |
| `stage.js` | Tells each scene how much room its flowers have. |

## Notes

- The fonts (Shrikhand, Mukta, Rozha One, Kalam and Caveat) load from Google Fonts. Without a connection the pages use system fonts.
- The pages need WebGL. Any current Chrome, Firefox, Safari or Edge has it.
- `love-heart.html` draws its phrases with the fonts already on your system. A language whose script is missing (for example Thai on a bare Windows install) shows as boxes; the rest of the heart is unaffected.
- Short links (`/f#...`): the card is locked in the browser (AES-GCM) and saved in a Cloudflare D1 database, bound to the Pages project as `DB`. The key is only in the link after the `#`, which browsers do not send, so the saved card cannot be read. Anyone who has the link can open the card.
- If a card cannot be saved, for example without the database, the long link is given instead. It holds the whole card and needs nothing saved.
- `python -m http.server` does not run `functions/`, so local copies give long links.

## Branches

- `main` is the finished version. Only put work here that is ready for visitors.
- `develop` is for new work. Make changes here and test them first.

To start working:

```
git switch develop
git pull
```

When the work on `develop` is ready, move it to `main`:

```
git switch main
git pull
git merge develop
git push
git switch develop
```
