// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// The parts of TicketNFT that other contracts can use
interface ITicketNFT {
    // Data saved for each ticket
    // The price is stored in wei
    struct TicketData {
        uint256 eventId;
        uint256 categoryId;
        uint256 originalPrice;
        bool used;
        bool invalidated;
    }

    // The message that the ticket owner signs for the check-in
    // deadline = the last moment when the request can be used
    // validator = the only address that can use the request
    struct CheckInRequest {
        uint256 ticketId;
        uint256 eventId;
        uint256 nonce;
        uint256 deadline;
        address validator;
    }

    // Announces that a new ticket was created
    event TicketMinted(uint256 indexed ticketId, uint256 indexed eventId, address indexed owner);

    event MarketplaceSet(address indexed marketplace);

    event TicketInvalidated(uint256 indexed ticketId);

    event TicketValidated(uint256 indexed ticketId, address indexed validator);

    // The EventManager address given to the constructor is zero
    error ZeroEventManagerAddress();

    error CallerIsNotEventManager(address caller);

    error TicketDoesNotExist(uint256 ticketId);

    error TransferNotAllowed();

    error CallerIsNotDeployer(address caller);

    error CallerIsNotMarketplace(address caller);

    error MarketplaceAlreadySet();

    error AddressIsNotContract(address account);

    error TicketAlreadyUsed(uint256 ticketId);

    error TicketAlreadyInvalidated(uint256 ticketId);

    error ResaleNotAllowed(uint256 eventId);

    error CallerIsNotValidator(address caller);

    error WrongValidator();

    error WrongEvent();

    error EventNotActive(uint256 eventId);

    error RequestExpired();

    error WrongNonce();

    error InvalidSignature();

    function mintTicket(address to, uint256 eventId, uint256 categoryId, uint256 originalPrice, string calldata uri)
        external
        returns (uint256 ticketId);

    function marketplaceTransfer(address from, address to, uint256 ticketId) external;

    function invalidateTicket(uint256 ticketId) external;

    function validateTicket(CheckInRequest calldata request, bytes calldata signature) external;

    function getTicket(uint256 ticketId) external view returns (TicketData memory);

    function getNonce(uint256 ticketId) external view returns (uint256);
}
