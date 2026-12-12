# 3D Botanical Flowers

Point-line flowers drawn in the browser with WebGL. There is no build step
and no library to install. Open a page and the flowers grow.

## Pages

| Page | What it shows |
| --- | --- |
| `index.html` | Menu with a link to each page. |
| `bouquet.html` | Bouquet builder. Pick up to 10 stems from 5 flowers, choose paper and ribbon, write a card, save the image or copy the link. |
| `botanical-point-lines.html` | Seven single-flower scenes: lily, garden rose, red spider lily, sunflower, lavender, hydrangea and a mixed bouquet. |
| `tulip.html` | A field of tulips with butterflies. |
| `pinkblue.html` | A pink and blue lily garden with butterflies. |

## Run it locally

The pages load other files (`butterflies.js`, `card.js`, `cardDraw.js`), so open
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

Every page has a message card in the top-right corner.

- Click the name after **For**. Type the name of the person you send the flowers to.
- Click the message text. Type your message.
- Click the name after **with love**. Type your own name.
- **Copy link** puts the page link on the clipboard. The link keeps the name, the message and, on the bouquet page, the flowers, paper and ribbon.
- **Save image** downloads a PNG of the scene with the card on it.

A link looks like this:

```
tulip.html#to=Sam&m=Happy%20birthday&from=Robin
```

## Controls

| Page | Mouse and touch | Keyboard |
| --- | --- | --- |
| `bouquet.html` | Drag to orbit. Scroll to zoom. | None. Use the buttons and boxes at the bottom. |
| `botanical-point-lines.html` | Move the mouse to look around. Drag to orbit. Scroll or pinch to zoom. | `Space` pauses. Arrow keys change the flower. `1` to `7` picks a flower. |
| `tulip.html` | Drag to orbit. Scroll to zoom. | `Space` pauses. |
| `pinkblue.html` | Drag to orbit. Scroll to zoom. Click the scene to bring the butterflies to that spot. | None. |

The bouquet page buttons:

- **Shuffle** fills the bouquet with random flowers.
- **Clear** removes every flower.
- **Paper** and **Ribbon** change the wrap and the tie.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Menu page and its styles. |
| `bouquet.html` | Bouquet builder: picker, 3D bouquet, wrap, ribbon, message card, save and share. |
| `botanical-point-lines.html` | The seven single-flower scenes. |
| `tulip.html` | Tulip scene. |
| `pinkblue.html` | Lily scene. |
| `butterflies.js` | Butterflies drawn on a canvas above the 3D scene. |
| `card.js` | Message card for the three flower pages: markup, styles, link text, save and copy buttons. |
| `cardDraw.js` | Draws the card on the saved image. Used by `card.js` and `bouquet.html`, so the saved card looks the same on every page. |

## Notes

- The pages need WebGL. Any current Chrome, Firefox, Safari or Edge has it.
- Text typed into the card stays in the page link only. Nothing is sent to a server.
- The card text is not stored anywhere else. Keep the copied link if you want to keep the message.
