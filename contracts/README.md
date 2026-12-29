The [Solidity source](TheLastToken.sol) defines a non-transferable, one-inscription-per-writer ERC-721 collection. Building it does not deploy it. See the [Sepolia notes](../README.md) before signing.

Use `inscribe(string)` for a Keccak-derived default or `inscribeWithMotif(string,uint8)` for an explicit choice (0 dusk, 1 indigo, 2 slate, 3 frost). The web client always submits the displayed choice. `motif(id)` returns the stored selection. Transfers revert even for approved operators.

## Separate Light 02 experiment

[Light02Archive.sol](Light02Archive.sol) is exercised only in a local VM by [rehearse02.mjs](../scripts/rehearse02.mjs). No NFT, owner role, fees, payable entry points or edit method. This experiment is unaudited. The browser wallet flow does not deploy it.

* `archive(bytes)` accepts exactly 346 raw bytes once per sender. All bit patterns are valid, including a blank work. The sender address does not establish authorship. In a public deployment all data would be public.
* `Archived(address indexed writer, bytes32 indexed digest)` records the sender and Keccak-256 of the raw bytes. The event alone cannot reconstruct the work.
* `count()` and `writerAt(i)` enumerate senders from 1 through count in insertion order.
* `read(address)` returns those bytes to any caller, reverting with `NoWork()` for an absent entry.
* `instructions()` gives the bit order, timing, pitches and frame layout in plain text. See the [offline recovery instructions](../README.md#light-02-paper-cinema).
