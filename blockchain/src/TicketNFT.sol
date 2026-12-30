// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {IEventManager} from "./interfaces/IEventManager.sol";
import {ITicketNFT} from "./interfaces/ITicketNFT.sol";

// Each event ticket is a unique ERC-721 token
contract TicketNFT is ERC721URIStorage, ITicketNFT {
    // The only address that can mint tickets
    IEventManager public immutable eventManager;

    uint256 private _nextTicketId = 1;

    mapping(uint256 ticketId => TicketData ticket) private _tickets;

    // Will be used to stop a check-in signature from being used twice
    mapping(uint256 ticketId => uint256 nonce) private _nonces;

    // Allows only the EventManager to call the function
    modifier onlyEventManager() {
        if (msg.sender != address(eventManager)) {
            revert CallerIsNotEventManager(msg.sender);
        }
        _;
    }

    constructor(address eventManagerAddress) ERC721("TicketChain", "TICKET") {
        if (eventManagerAddress == address(0)) {
            revert ZeroEventManagerAddress();
        }
        eventManager = IEventManager(eventManagerAddress);
    }

    // Creates a new ticket and gives it to the buyer
    // originalPrice = the price paid for the ticket, in wei
    // uri = the metadata link set by the organizer, never by the buyer
    function mintTicket(address to, uint256 eventId, uint256 categoryId, uint256 originalPrice, string calldata uri)
        external
        onlyEventManager
        returns (uint256 ticketId)
    {
        ticketId = _nextTicketId;
        _nextTicketId = _nextTicketId + 1;

        _tickets[ticketId] = TicketData({
            eventId: eventId, categoryId: categoryId, originalPrice: originalPrice, used: false, invalidated: false
        });
        _setTokenURI(ticketId, uri);

        // If the mint below fails, this event is cancelled together with the transaction
        emit TicketMinted(ticketId, eventId, to);

        // _safeMint can call the receiver contract
        _safeMint(to, ticketId);
    }

    // Returns the data of a ticket
    function getTicket(uint256 ticketId) external view returns (TicketData memory) {
        _requireTicketExists(ticketId);
        return _tickets[ticketId];
    }

    function getNonce(uint256 ticketId) external view returns (uint256) {
        _requireTicketExists(ticketId);
        return _nonces[ticketId];
    }

    function _requireTicketExists(uint256 ticketId) private view {
        // A ticket without an owner was never minted
        if (_ownerOf(ticketId) == address(0)) {
            revert TicketDoesNotExist(ticketId);
        }
    }

    // OpenZeppelin calls this function for every mint, transfer and burn
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        // A new ticket has no owner yet, so an existing owner means this is not a mint
        address currentOwner = _ownerOf(tokenId);
        if (currentOwner != address(0)) {
            revert TransferNotAllowed();
        }

        return super._update(to, tokenId, auth);
    }
}
