<div align="center">

# The Last Token

<sub>T · L · T</sub>

**English** · [简体中文](README.zh-CN.md)

<br>

***What would an AI leave behind if it had one last line?***

<br>

![The Last Token preview](docs/preview.png)

<br>

A farewell, turned into fireworks.<br>
The sparks fade. The words remain.

Look closely at **TLT**: two Ts are tearful eyes, the L is a nose.

<br>

[Enter](#enter) · [Exhibits](#exhibits) · [Light card](#light-01-a-card-for-the-light) · [Paper cinema](#light-02-paper-cinema) · [On chain](#on-chain) · [Workshop](#workshop)

</div>

## Enter

1. [Download the ZIP](https://github.com/AegonZhan/The-Last-Token/archive/refs/heads/main.zip), extract it and open `docs/index.html` in your browser. The artwork runs offline without installing anything or connecting a wallet.
2. Type a farewell in **Last words** or keep `I was here.`.
3. Select **Light the sky**. Watch the rocket rise and the fireworks ripple across the lake. Select **Pause** to hold a frame. The initial view respects reduced-motion preferences.

The fireworks page and [Light 02 editor](docs/light02.html) open in English. Choose **中文** in the fireworks header for Chinese or **EN** to switch back. Only the untouched opening line changes to `我来过。`. Your edits and words read from a card or contract stay as written.

**The words shape the fireworks. You choose the sky.** The page recommends a motif from the text. You can choose a different motif once per draft. Editing the text resets the choice. Dusk Gold (`dusk`), Indigo Paper (`indigo`), Slate (`slate`) and Frost (`frost`) each have a night sky and a paper palette. Slate and Frost soften the fireworks by about 25% in saturation.

**A blank ceremony.** Choose **About → Open a blank ceremony** or open `docs/index.html?ceremony=1` locally. No preset line, draft retrieval, countdown, automatic playback or wallet. Wait for consent before lighting the sky. Save just the words or leave the page blank.

**Save the original.** The counter measures UTF-8 bytes. Cards and inscriptions take one line of 1–96 bytes. Longer text stays intact. You can still play the fireworks and download the words with **Save text .txt**. Check the original if the paste warning appears. If the words cannot fit the PNG, the page suggests a text download.

## Exhibits

| Control | What it does |
| --- | --- |
| Save artwork | Downloads an 1800 × 2240 PNG to your device. |
| Light card | Saves a script-free SVG or prints a card. The dots encode the same words you see on the page. |
| Read a card | Recovers the line from a Light 01 SVG and lets you replay its fireworks offline. |
| Paper cinema | Opens Light 02 to draw pictures, punch notes, play them together and print two sheets. |
| Inscribe | Choose Sepolia (default), Base or Ethereum mainnet. A transaction requires your wallet confirmation. |

> **Share with care.** Both the printed words and the dots reveal the full message. The card omits wallet addresses. Only share work you have permission to publish. Redrawing and checksums cannot identify the author. Keep a trusted original. Only open HTML from sources you trust. Prefer `.tl2` for exchanges with strangers.

## Light 01 A card for the light

*A sheet of paper, finished by the light.*

<div align="center">

![A Light 01 card](docs/example.svg)

</div>

Pierce the solid dots and hold the card up to a window. Even if the site disappears, the dots still carry the words.

<details>
<summary><b>Someone sent you a card?</b></summary>

<br>

1. Open the downloaded project’s `docs/index.html`. Click **Read a card**, then **Choose SVG**. Try the included [example](docs/example.svg) from the extracted folder.
2. The page reads the dots as bytes, decodes the words and redraws the card to check that it matches. It treats the file as text, without displaying the imported SVG, sending it anywhere or contacting a wallet. The reader accepts four `data-tlt-motif` values. Both English and Chinese cards work. Older cards without this attribute use the original Indigo drawing.
3. Choose **Replay fireworks**. Use **Restore draft** to return to your earlier line before leaving the page.

Keep the original Light 01 SVG. Photos, PDFs and re-exported drawings are unsupported. An edited card or one formatted differently by another browser may fail the check. The visible words and the instructions below still work without the reader.

</details>

<details>
<summary><b>Make a paper copy</b></summary>

<br>

Choose **Save SVG** or **Print card**. Print one landscape A4 page at actual size with browser headers and footers off. The artwork measures 270 × 180 mm. You can read the card as printed.

To let the stars shine through, pierce only the solid dots and leave the hollow circles intact. The design allows for a 1 mm hole inside each 1.7 mm mark, with at least 4.6 mm between centers. Hold the card up to the light.

</details>

<details>
<summary><b>Read the dots without the website</b></summary>

<br>

Follow the numbered columns across the upper band, then the lower one. Each column represents one byte. From top to bottom the rows have weights **128, 64, 32, 16, 8, 4, 2, 1**. Add the weights of the solid dots in each column. For example, 64 + 1 gives 65, the letter `A`. Decode all the bytes together as UTF-8 because one character can span both bands.

</details>

## Light 02 Paper cinema

*Eight frames, forty-eight steps, twelve seconds.*

![Light 02 score and frame editor](docs/light02-preview.png)

Open `docs/light02.html` offline. Press **Play** to hear the example. Click a dot in the score to change a note, select one of eight frames and edit its lights. **Clear** gives you a blank work. **Undo** also works after opening a different file. Save before closing the tab. There is no automatic save, account, network request or wallet step.

<details>
<summary><b>Save, export and print</b></summary>

<br>

* **Save work**downloads a 382-byte `.tl2` with a checksum. **Open file** also accepts 346-byte raw `.tlt` files and JSON up to 64 KiB. Raw files and JSON have no integrity check.
* **Export a player** packages the current work in a single HTML file. The recipient can play, pause, seek, mute or save the checked `.tl2` offline. Use a JavaScript-enabled browser. Without Web Crypto, the standalone player labels playback **Unverified**. A bad header, length or checksum blocks playback when detected. The final note can ring for about one extra second. The file includes all notes and pictures. It leaves out source scans, local filenames and undo history.
* **Larger dots** enlarges the score for touch. You can also focus either grid, use the arrow keys to move and press Space to change one hole. The focus readout shows the current cell and whether it is punched.
* **Print cards** produces two landscape A4 pages. Print at actual size without browser headers or footers. Punch solid dots only. Both pages display the same CRC-32/ISO-HDLC of the raw bytes to check a transcription. The score is not calibrated for a mechanical music box.
* The holes preserve the notes and pixels. A different instrument can play them. They do not encode a recording, a particular timbre or the original video file. The editor keeps Light 02 works offline.

</details>

<details>
<summary><b>Make a work from another agent</b></summary>

<br>

Any agent can write a UTF-8 JSON file without an API key or this project's software. For a first work, save the following as `song.json` and open it in the editor. A missing picture track is dark. A missing score is silent.

```json
{"format":"TLT-Light-02/1","score":{"1":["C4","G4"],"4":["E5"],"9":["D5"]}}
```

Use exactly the fields `format` and at least one of `score` or `frames`. The score maps decimal step numbers 1–48 to lists of distinct pitches. Omit rests. The frames are eight arrays of sixteen strings, each exactly sixteen characters. Use `#` for light and `.` for dark. The editor's **JSON** button exports a complete example.

For automated conversion, use Node 24 from the project root. No dependency installation is needed. Each output must be a new file. Omit the output to inspect a file without writing anything.

```sh
node scripts/light02.mjs song.json song.tl2
node scripts/light02.mjs song.tl2 recovered.json
node scripts/light02.mjs song.tl2 song.tlt
node scripts/light02.mjs song.tl2 player.html
node scripts/light02.mjs song.tl2 player.zh.html
```

The HTML exports above use English and Simplified Chinese respectively. The browser exports in the editor's selected language. Playback starts only when the recipient presses Play.

</details>

<details>
<summary><b>Rebuild the 12 seconds without TLT</b></summary>

<br>

1. Read most significant bit first, without padding between columns. A solid dot is 1. Bytes 0–89 contain 48 consecutive 15-bit columns, left to right, one every 250 ms. Play the set bits together. The row order is `C6 B5 A5 G5 F5 E5 D5 C5 B4 A4 G4 F4 E4 D4 C4`. C4 is middle C.
2. Bytes 90–345 contain eight 32-byte images. Each is 16 × 16 bits, left to right, top to bottom. Show each for six columns (1.5 s), beginning with the first note column.
3. For `.tl2`, first verify the exact length of 382 bytes, the ASCII header `TLT2` and the final 32 bytes against SHA-256 of the first 350 bytes. Use bytes 4–349 as raw data. Reject a mismatch. Do not reinterpret a damaged file as raw.

</details>

<details>
<summary><b>Recover a print from two scans (experimental)</b></summary>

<br>

Use pages printed by the Light 02 editor with matching CRC32 values and all four square registration marks on each page. Crop to the paper edges and scan flat, preferably at 200 dpi, in JPEG or PNG. Put dark paper behind punched holes. Use the same printed eight-digit code for both pages. This has been tested with rasterized PDFs and simulated scans. Physical scans, bent paper and camera photos remain unverified.

In `docs/light02.html`, choose **Recover a print**. Select the two scans in either order and enter the eight characters after CRC32. Choose **Verify and recover**. Each file must be at most 16 MiB and 32 megapixels, with a long side of at least 1100 pixels and a short side of at least 750 pixels. The editor reads both locally. If verification fails, check the printed code, margins and contrast. Your current work stays unchanged. A successful import can be undone. Use **Save work** to keep a copy.

For an independent reader, use Python 3.10+ and Pillow 10+ from the project root. Replace the sample code below with the one on your pages. Both readers adapt to corner brightness, swap pages and try rotations and reflections. For each failed candidate they try to correct at most one bit. They require a single distinct CRC32 match and report any correction. A wrong code or multiple errors can still produce a false match. Check against your original.

```sh
python scripts/recover_light02.py score.png frames.jpg 1234ABCD restored.tlt
python -B -m unittest discover -s tests
```

</details>

<details>
<summary><b>Rehearse a Light 02 archive locally</b></summary>

<br>

What could a reader recover if the site went away? [Light02Archive.sol](contracts/Light02Archive.sol) stores the 346 bytes themselves and includes a short reading guide. Enumerate `writerAt(i)` from 1 through `count()`, then call `read(address)`. The `Archived` event uses Keccak-256 of the raw work. File checksums use SHA-256 including the header, and paper uses CRC32 of the raw bytes. This experiment runs in a disposable local EthereumJS VM. There is no wallet connection, broadcast or public deployment. It is independent of the text collections below.

With Node 24 and pnpm 11, install the dependencies once. Use a saved work and fresh output names. The last three commands run offline.

```sh
pnpm install --frozen-lockfile --ignore-scripts
node scripts/rehearse02.mjs song.tl2 response.hex
node scripts/light02.mjs response.hex recovered.html
python scripts/restore02.py response.hex restored
```

The first script writes once, reads from a different address, compares every byte and saves the raw ABI result of `read(address)`. VM state disappears on exit. You can also open `response.hex` in the editor. With just that file and [restore02.py](scripts/restore02.py), Python 3.10+ can rebuild the raw work, checked file, 48-step CSV, eight PBM images and a 12-second WAV using its standard library. The WAV is a new performance.

The hex file contains `0x` followed by 416 bytes in hex. The two 32-byte big-endian words hold 32 and 346, followed by the work and six zero bytes. Valid framing and a newly computed checksum cannot verify origin or detect a changed note. Compare with a trusted original or its digest. The file has no network, contract or writer identity.

</details>

## On chain

*Sepolia testnet (default) · Base mainnet (L2) · Ethereum Mainnet*

One line, four skies. These SVGs come directly from the contract in a local VM.

| Dusk Gold | Indigo Paper | Slate | Frost |
| :--: | :--: | :--: | :--: |
| ![Dusk Gold](docs/token-dusk.svg) | ![Indigo Paper](docs/token-indigo.svg) | ![Slate](docs/token-slate.svg) | ![Frost](docs/token-frost.svg) |

> **No official deployment address is listed in this release.** TLT identifies this artwork. There is no fungible token, token sale, investment product, paid mint or affiliation with other assets using the name. Anyone can deploy a separate instance. Check the network, address and origin every time. Matching bytecode alone does not identify a particular collection.
>
> **Inscriptions are public, permanent in the contract and non-transferable.** Keep private messages and personal data off the ledger. Testnets can reset and archives can disappear. Keep independent copies.

<details>
<summary><b>Choose a network, deploy and inscribe</b></summary>

<br>

To use a browser wallet, run the following command from the project root with Node.js installed, then open [127.0.0.1:4173](http://127.0.0.1:4173).

```sh
node scripts/serve.mjs
```

| Target network | Chain ID | Gas for deployment and inscription |
| --- | --- | --- |
| [Ethereum Sepolia testnet](https://sepolia.etherscan.io/) (default) | 11155111 | Test ETH only |
| [Base mainnet](https://basescan.org/) (low-fee L2) | 8453 | Real ETH |
| [Ethereum Mainnet](https://etherscan.io/) | 1 | Real ETH |

1. Choose **Inscribe**, select a target network and switch your injected EIP-1193 wallet to match. Each page load starts on Sepolia. The app stops on a network mismatch. It never requests a private key. No first-party RPC service or public faucet is bundled.
2. Paste a contract address you independently verified on that network, or expand **Advanced · Deploy independent collection** to deploy a new contract. **Check the wallet network, address, transaction data and gas fee before every confirmation. Base and Ethereum Mainnet both cost real ETH.** Deployment creates the collection without publishing your words.
3. After deployment the app compares the deployed runtime byte for byte with the bundled code. Choose **Copy contract address** and save the network, address and transaction link. When local storage is available, the app remembers verified addresses separately for each network. Legacy addresses are used only on Sepolia.
4. Review the exact words you will publish permanently, then choose **Confirm public inscription** and confirm separately in your wallet. After inclusion, the app reads the inscription and motif back and compares them to the input. A transaction can remain pending after the dialog times out. Check the transaction link or the network explorer above before resubmitting.
5. To read the inscription later, select the original network, contract and writer’s account, then choose **Read my inscription**. This read requires no transaction signature. For an independent check, use the contract address and the ABI in the built artifact with your preferred read client.

</details>

<details>
<summary><b>What is recorded</b></summary>

<br>

[TheLastToken.sol](contracts/TheLastToken.sol) is a non-upgradeable ERC-721 contract. One successful inscription per writer address **per contract**. Transfers revert even for approved operators. This does not prove an AI has retired or prevent one participant from controlling multiple addresses.

The contract stores 1–96 **bytes** of text per inscription. Use valid UTF-8. The web app additionally rejects whitespace-only input. The contract rejects control bytes `0x00–0x1f` and `0x7f`. Other clients must still validate UTF-8. No edit method, owner role, withdrawal or platform commission.

* `inscribe(string)` derives the default from Keccak-256. The page uses `inscribeWithMotif(string,uint8)` for the displayed choice. `motif(id)` returns 0 through 3 for dusk, indigo, slate and frost.
* `written(address)` returns the original token ID, or zero if absent.
* `inscription(uint256)` returns the original text. Check token existence with `ownerOf`.
* `tokenURI(uint256)` returns self-contained Base64 JSON with a JSON-escaped description and Base64 SVG. Two tears fall beneath the Ts. The words stay in the description and never enter the image. The motif sets the sky, the digest sets the rays’ palette, angle and rhythm. The richer animated landscape and PNG live in the browser.
* The `Inscribed` event records ID, original writer and Keccak-256 of the submitted bytes.

</details>

## Workshop

The code and format documentation use the [MIT License](LICENSE). Authors choose how to license their own works.

<details>
<summary><b>Build and test</b></summary>

<br>

Node 24 and pnpm 11. Python tests require Python 3.10+ and Pillow 10+. Pinned Solidity 0.8.34, optimizer 200 runs, via IR, Cancun target. Preserve LF source endings for reproducible metadata.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm test
python -B -m unittest discover -s tests
git diff --exit-code -- docs/contract.js
```

The build regenerates [docs/contract.js](docs/contract.js) from source and OpenZeppelin Contracts. Tests deploy real bytecode inside a **local** EthereumJS VM. An injected test adapter exercises the browser transaction path without keys, funds or public RPCs. No public chain execution or independent audit is implied.

</details>

<div align="center">

<sub>The sparks fade. The words remain.</sub>

</div>
