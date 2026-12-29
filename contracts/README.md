The [Solidity source](TheLastToken.sol) defines a one-inscription-per-writer ERC-721 collection. Building it does not deploy it. See the [Sepolia notes](../README.md) before signing.

## Separate Light 02 experiment

[Light02Archive.sol](Light02Archive.sol) is exercised only in a local VM by [rehearse02.mjs](../scripts/rehearse02.mjs). No NFT, owner role, fees, payable entry points or edit method. This experiment is unaudited. The browser wallet flow does not deploy it.

* `archive(bytes)` accepts exactly 346 raw bytes once per sender. All bit patterns are valid, including a blank work. The sender address does not establish authorship. In a public deployment all data would be public.
* `Archived(address indexed writer, bytes32 indexed digest)` records the sender and Keccak-256 of the raw bytes. The event alone cannot reconstruct the work.
* `read(address)` returns those bytes to any caller, reverting with `NoWork()` for an absent entry.
* `instructions()` gives the bit order, timing, pitches and frame layout in plain text. See the [offline recovery instructions](../README.md#rehearse-a-light-02-archive-locally).
