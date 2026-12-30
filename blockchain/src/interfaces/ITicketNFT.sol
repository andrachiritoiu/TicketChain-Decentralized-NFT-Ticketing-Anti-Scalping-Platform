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

    // Announces that a new ticket was created
    event TicketMinted(uint256 indexed ticketId, uint256 indexed eventId, address indexed owner);

    event MarketplaceSet(address indexed marketplace);

    event TicketInvalidated(uint256 indexed ticketId);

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

    function mintTicket(address to, uint256 eventId, uint256 categoryId, uint256 originalPrice, string calldata uri)
        external
        returns (uint256 ticketId);

    function marketplaceTransfer(address from, address to, uint256 ticketId) external;

    function invalidateTicket(uint256 ticketId) external;

    function getTicket(uint256 ticketId) external view returns (TicketData memory);

    function getNonce(uint256 ticketId) external view returns (uint256);
}
