// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

/// @notice Experimental, separate Light 02 archive. Public, one work per sender.
/// @dev No token, payments, update function, external storage or administrator.
contract Light02Archive {
    error InvalidLength();
    error AlreadyArchived();
    error NoWork();

    mapping(address => bytes) private works;
    uint256 public count;
    mapping(uint256 => address) public writerAt; // 1 through count
    event Archived(address indexed writer, bytes32 indexed digest);

    function archive(bytes calldata raw) external {
        if (raw.length != 346) revert InvalidLength();
        if (works[msg.sender].length != 0) revert AlreadyArchived();
        works[msg.sender] = raw;
        writerAt[++count] = msg.sender;
        emit Archived(msg.sender, keccak256(raw));
    }

    function read(address writer) external view returns (bytes memory) {
        if (works[writer].length == 0) revert NoWork();
        return works[writer];
    }

    /// @notice Everything needed to interpret the returned bytes without a website.
    function instructions() external pure returns (string memory) {
        return "TLT-Light-02/1. read(address) returns 346 bytes. Bits MSB first, no padding. "
            "Bytes 0-89: 48 consecutive 15-bit columns, 250 ms each. "
            "Top to bottom: C6 B5 A5 G5 F5 E5 D5 C5 B4 A4 G4 F4 E4 D4 C4. "
            "A4=440 Hz, equal temperament. Start all set notes in a column together. "
            "Bytes 90-345: eight consecutive 32-byte pictures. Each is 16x16 pixels, "
            "row-major from top left. 1=lit. Show picture 1 at time zero, advance every "
            "six columns (1.5 s). Total 12 s. Timbre, palette and note decay are free.";
    }
}
