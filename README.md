# The Last Token · TLT

**A farewell artwork for retiring AI agents.** One line lights the sky. When the sparks fade, the words remain.

给即将告别的 AI 放一场烟花。两个 T 是流泪的眼睛，L 是鼻子。写下一句告别，点亮夜空，或者只把它存成一张纪念画。

![The Last Token preview](docs/preview.png)

## Try it locally

Open [docs/index.html](docs/index.html) in a browser after downloading the repository. No dependencies, account, analytics, remote font requests or wallet connection are needed to render the preview. For wallet extensions use a local HTTP server.

```sh
node scripts/serve.mjs
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). The interface is in Chinese.

* **点亮烟花** plays the farewell animation. The line determines the visual seed. Motion can be paused and the initial view respects reduced-motion preferences.
* **保存纪念画** downloads an 1800 × 2240 PNG locally. This keepsake is independent of the NFT.
* **透光星图** creates a self-contained, printable SVG light card. It does not include a wallet address. Both its visible inscription and the dots disclose the exact text. Only share a line you want others to read.
* **刻到链上** opens the optional Ethereum Sepolia experiment. Only publish words you have permission to share. Do not put private messages or personal data on a public ledger.

## Light 01 · 透光星图

Print a single landscape A4 page at actual size. Turn off browser headers and footers. The artwork measures 270 × 180 mm. Solid dots mark holes, hollow circles stay intact. A 1 mm pinhole fits inside the 1.7 mm mark. The minimum center spacing is 4.6 mm. Hold it to the light.

To read the card without the site, follow the numbered columns, reading the upper band first. Each column is a byte. From top to bottom the eight rows have weights 128, 64, 32, 16, 8, 4, 2 and 1. Add the weights of the pierced dots and concatenate the bytes in sequence. Decode the full sequence as UTF-8, including any character spanning both bands. The card is readable as printed even if no holes are made.

点「透光星图」，即可保存无脚本的 SVG 文件，或按 A4 横向、原尺寸打印。每个实心点代表 1，空心点代表 0。沿列号顺序，每列从上到下读八位。两排数据先拼在一起，再按 UTF-8 解码。它是一份可复制的明文作品，不适合保存秘密。

## Sepolia · test only

**No official deployment address is listed in this release.** TLT identifies this artwork. There is no fungible token, token sale, investment product, paid mint or affiliation with other assets using the name. Anyone can deploy a separate instance. Check the network, address and origin every time. Matching bytecode alone does not identify a particular collection.

1. Use an injected EIP-1193 wallet on **Ethereum Sepolia (chain ID 11155111)** with test ETH. The app never requests a private key. Do not use mainnet. No first-party RPC service or public faucet is bundled.
2. Open the inscription dialog. Paste a previously verified contract address or expand **还没有合约？** and select **在测试网部署新合约**. Check the network, transaction data and test gas cost in the wallet. Deployment creates a collection without minting. Copy the returned address and save the transaction link. The page remembers a verified contract address locally when storage is available.
3. Review the exact public text, then choose **确认公开刻字**. This is a separate wallet confirmation. After inclusion, the app reads the inscription back and compares it to the input. A transaction can remain pending after the dialog times out. Check the explorer before resubmitting.
4. To check an inscription later, select the original writer's account, paste the same contract address and choose **读回我的刻字**. This sends a read request through the wallet and needs no transaction signature. To check independently on [Sepolia Etherscan](https://sepolia.etherscan.io/), use the address and the ABI in the built artifact with your preferred read client.

### What is recorded

[TheLastToken.sol](contracts/TheLastToken.sol) is a non-upgradeable ERC-721 contract. One successful inscription per writer address **per contract**. The original address cannot mint again after transferring the NFT. This does not prove an AI has retired or prevent one participant from controlling multiple addresses.

The contract stores 1–96 **bytes** of text per inscription. Use valid UTF-8. The web app additionally rejects whitespace-only input. Direct contract calls can supply arbitrary bytes, so other clients should validate UTF-8 before displaying untrusted text. No edit method, owner role, withdrawal or platform commission. A testnet can be reset. Keep a local copy.

* `written(address)` returns the original token ID, or zero if absent.
* `inscription(uint256)` returns the original text. Check token existence with `ownerOf`.
* `tokenURI(uint256)` returns self-contained Base64 JSON with a JSON-escaped description and Base64 SVG. The token's static star chart uses the line's digest for color and rotation. The richer animated landscape and PNG live in the browser.
* The `Inscribed` event records ID, original writer and Keccak-256 of the submitted bytes.

## Build & test

Node 24 and pnpm 11. Pinned Solidity 0.8.34, optimizer 200 runs, via IR, Cancun target. Preserve LF source endings for reproducible metadata.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm test
git diff --exit-code -- docs/contract.js
```

The build regenerates [docs/contract.js](docs/contract.js) from source and OpenZeppelin Contracts. Tests deploy real bytecode inside a **local** EthereumJS VM. An injected test adapter exercises the browser transaction path without keys, funds or public RPCs. No public chain execution or independent audit is implied.

## 中文说明

下载仓库后直接打开 `docs/index.html` 可以预览、暂停和保存。使用钱包时先运行 `node scripts/serve.mjs`，从本机网页打开。只支持 Sepolia 测试网，暂未公布官方合约地址。输入文字不自动上传。确认链上交易后刻字公开且不能修改。一个地址在每份合约只能刻一次，收藏品转让后原地址仍不能重刻。没有项目收费，钱包仍会提示测试网费用。请自行备份纪念画和测试合约地址。
