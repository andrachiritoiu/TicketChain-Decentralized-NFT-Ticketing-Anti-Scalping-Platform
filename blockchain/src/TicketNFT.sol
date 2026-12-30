// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

// Each event ticket is a unique ERC-721 token
contract TicketNFT is ERC721 {
    // Data saved for each ticket
    // The price is stored in wei
    struct Ticket {
        uint256 eventId;
        uint256 categoryId;
        uint256 originalPrice;
    }

    // The only address that can mint tickets
    address public immutable eventManager;

    uint256 private _nextTicketId = 1;

    mapping(uint256 ticketId => Ticket ticket) private _tickets;

    // Announces that a new ticket was created
    event TicketMinted(uint256 indexed ticketId, uint256 indexed eventId, address indexed owner);

    // The EventManager address given to the constructor is zero
    error ZeroEventManagerAddress();

    error CallerIsNotEventManager(address caller);

    error TicketDoesNotExist(uint256 ticketId);

    error TransferNotAllowed();

    // Allows only the EventManager to call the function
    modifier onlyEventManager() {
        if (msg.sender != eventManager) {
            revert CallerIsNotEventManager(msg.sender);
        }
        _;
    }

    constructor(address eventManagerAddress) ERC721("TicketChain", "TICKET") {
        if (eventManagerAddress == address(0)) {
            revert ZeroEventManagerAddress();
        }
        eventManager = eventManagerAddress;
    }

    // Creates a new ticket and gives it to the buyer
    // originalPrice = the price paid for the ticket, in wei
    function mintTicket(address to, uint256 eventId, uint256 categoryId, uint256 originalPrice)
        external
        onlyEventManager
        returns (uint256 ticketId)
    {
        ticketId = _nextTicketId;
        _nextTicketId = _nextTicketId + 1;

        _tickets[ticketId] = Ticket({eventId: eventId, categoryId: categoryId, originalPrice: originalPrice});

        // If the mint below fails, this event is cancelled together with the transaction
        emit TicketMinted(ticketId, eventId, to);

        // _safeMint can call the receiver contract
        _safeMint(to, ticketId);
    }

    // Returns the data of a ticket
    function getTicket(uint256 ticketId) external view returns (Ticket memory) {
        // A ticket without an owner was never minted
        if (_ownerOf(ticketId) == address(0)) {
            revert TicketDoesNotExist(ticketId);
        }
        return _tickets[ticketId];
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
