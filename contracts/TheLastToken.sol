// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @notice A public, write-once inscription per originating address.
/// @dev No fees, privileged roles, upgrade mechanism or external metadata service.
contract TheLastToken is ERC721 {
    error AlreadyWritten();
    error InvalidLength();
    error Soulbound();
    error ControlCharacter();
    error InvalidMotif();
    mapping(uint256 => uint8) public motif;
    uint256 public count;
    mapping(address => uint256) public written;
    mapping(uint256 => string) public inscription;
    event Inscribed(uint256 indexed id, address indexed writer, bytes32 digest);

    constructor() ERC721("The Last Token", "TLT") {}

    function inscribe(string calldata line) external returns (uint256 id) {
        return _inscribe(line, uint8(uint256(keccak256(bytes(line))) % 4));
    }

    function inscribeWithMotif(string calldata line, uint8 choice) external returns (uint256) {
        if (choice > 3) revert InvalidMotif();
        return _inscribe(line, choice);
    }

    function _update(address to, uint256 id, address auth) internal override returns (address) {
        if (_ownerOf(id) != address(0)) revert Soulbound();
        return super._update(to, id, auth);
    }

    function _inscribe(string calldata line, uint8 choice) private returns (uint256 id) {
        if (written[msg.sender] != 0) revert AlreadyWritten();
        if (bytes(line).length == 0 || bytes(line).length > 96) revert InvalidLength();
        for (uint256 i; i < bytes(line).length; ++i) {
            bytes1 c = bytes(line)[i];
            if (c < 0x20 || c == 0x7f) revert ControlCharacter();
        }
        id = ++count;
        motif[id] = choice;
        written[msg.sender] = id;
        inscription[id] = line;
        emit Inscribed(id, msg.sender, keccak256(bytes(line)));
        _safeMint(msg.sender, id);
    }

    function _sky(uint256 seed, uint8 choice) private pure returns (bytes memory) {
        string[5] memory colors = [string("#ffcc83"), "#ffac96", "#9ad9ff", "#cebaff", "#aff2d7"];
        // Dusk, indigo, slate, frost. Preserve the seed and soften the last two.
        if (choice >= 2) colors = [string("#f0c993"), "#f2b4a3", "#a7d6f2", "#d2c3f6", "#b7ead5"];
        string[4] memory center = [string("#1c2542"), "#1d3346", "#2a2c30", "#26323f"];
        string[4] memory edge = [string("#070b1a"), "#0d1824", "#141518", "#121a24"];
        string memory hue = colors[seed % colors.length];
        return abi.encodePacked(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">',
            '<defs><radialGradient id="s"><stop stop-color="', center[choice], '"/><stop offset="1" stop-color="', edge[choice], '"/></radialGradient>',
            '<path id="r" d="M300 180Q306 128 300 81 M324 166L344 105 M273 154L264 108" fill="none" stroke="',
            hue, '" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 ', Strings.toString(3 + ((seed >> 16) % 6)),
            ' 2 7 4 ', Strings.toString(6 + ((seed >> 24) % 9)), '"/>',
            '<g id="q"><use href="#r"/><use href="#r" transform="rotate(30 300 300)"/><use href="#r" transform="rotate(60 300 300)"/></g>',
            '</defs><rect width="600" height="600" fill="url(#s)"/>',
            '<g transform="rotate(', Strings.toString((seed >> 8) % 30), ' 300 300)">',
            '<use href="#q"/><use href="#q" transform="rotate(90 300 300)"/>',
            '<use href="#q" transform="rotate(180 300 300)"/><use href="#q" transform="rotate(270 300 300)"/></g>',
            '<circle cx="300" cy="300" r="241" fill="none" stroke="',hue,'" stroke-dasharray="1 11"/>'
        );
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        string memory line = inscription[id];
        // Only fixed motifs and numeric parameters enter the SVG.
        uint8 choice = motif[id];
        string[4] memory ink = [string("#fbecd0"), "#e6dfcf", "#cfc8b8", "#dce8ef"];
        string[4] memory tear = [string("#ffdfae"), "#db9273", "#9a8a6e", "#8fb0c6"];
        bytes memory svg = abi.encodePacked(
            _sky(uint256(keccak256(bytes(line))), choice),
            '<path d="M189 261H265 M227 261V344 M288 261V329H326 M335 261H411 M373 261V344" stroke="', ink[choice], '" fill="none" stroke-width="10"/>',
            '<path d="M227 356C221 366 219 372 227 377C235 372 233 366 227 356Z M373 356C367 366 365 372 373 377C381 372 379 366 373 356Z" fill="', tear[choice], '"/>',
            '<text x="300" y="573" text-anchor="middle" fill="', ink[choice], '" opacity=".7" font-family="Georgia,serif" font-size="13" letter-spacing="6">THE LAST TOKEN #',
            Strings.toString(id), '</text></svg>');
        return string.concat("data:application/json;base64,", Base64.encode(abi.encodePacked(
            '{"name":"The Last Token #', Strings.toString(id), '","description":"', Strings.escapeJSON(line),
            '","image":"data:image/svg+xml;base64,', Base64.encode(svg), '"}'
        )));
    }
}
