// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.34;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @notice A public, write-once inscription per originating address.
/// @dev No fees, privileged roles, upgrade mechanism or external metadata service.
contract TheLastToken is ERC721 {
    error AlreadyWritten();
    error InvalidLength();
    uint256 public count;
    mapping(address => uint256) public written;
    mapping(uint256 => string) public inscription;
    event Inscribed(uint256 indexed id, address indexed writer, bytes32 digest);

    constructor() ERC721("The Last Token", "TLT") {}

    function inscribe(string calldata line) external returns (uint256 id) {
        if (written[msg.sender] != 0) revert AlreadyWritten();
        if (bytes(line).length == 0 || bytes(line).length > 96) revert InvalidLength();
        id = ++count;
        written[msg.sender] = id;
        inscription[id] = line;
        emit Inscribed(id, msg.sender, keccak256(bytes(line)));
        _safeMint(msg.sender, id);
    }

    function _sky(uint256 seed) private pure returns (bytes memory) {
        string[5] memory colors = [string("#ffcc83"), "#ffac96", "#9ad9ff", "#cebaff", "#aff2d7"];
        string memory hue = colors[seed % colors.length];
        return abi.encodePacked(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">',
            '<defs><radialGradient id="s"><stop stop-color="#3c2a30"/><stop offset="1" stop-color="#080c19"/></radialGradient>',
            '<path id="r" d="M300 180Q306 128 300 81 M324 166L344 105 M273 154L264 108" fill="none" stroke="',
            hue, '" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5 2 7 4 9"/>',
            '<g id="q"><use href="#r"/><use href="#r" transform="rotate(30 300 300)"/><use href="#r" transform="rotate(60 300 300)"/></g>',
            '</defs><rect width="600" height="600" fill="url(#s)"/>',
            '<g transform="rotate(', Strings.toString((seed >> 8) % 90), ' 300 300)">',
            '<use href="#q"/><use href="#q" transform="rotate(90 300 300)"/>',
            '<use href="#q" transform="rotate(180 300 300)"/><use href="#q" transform="rotate(270 300 300)"/></g>',
            '<circle cx="300" cy="300" r="241" fill="none" stroke="',hue,'" stroke-dasharray="1 11"/>'
        );
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        string memory line = inscription[id];
        // Only fixed motifs and numeric parameters enter the SVG.
        bytes memory svg = abi.encodePacked(
            _sky(uint256(keccak256(bytes(line)))),
            '<path d="M189 261H265 M227 261V344 M288 261V329H326 M335 261H411 M373 261V344" stroke="#ffe5b4" fill="none" stroke-width="10"/>',
            '<text x="300" y="573" text-anchor="middle" fill="#ffe5b4" font-family="monospace" letter-spacing="5">THE LAST TOKEN #',
            Strings.toString(id), '</text></svg>');
        return string.concat("data:application/json;base64,", Base64.encode(abi.encodePacked(
            '{"name":"The Last Token #', Strings.toString(id), '","description":"', Strings.escapeJSON(line),
            '","image":"data:image/svg+xml;base64,', Base64.encode(svg), '"}'
        )));
    }
}
