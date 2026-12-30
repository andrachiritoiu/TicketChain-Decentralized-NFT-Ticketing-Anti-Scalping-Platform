// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {IEventManager} from "./interfaces/IEventManager.sol";
import {ITicketNFT} from "./interfaces/ITicketNFT.sol";

// Each event ticket is a unique ERC-721 token
contract TicketNFT is ERC721URIStorage, EIP712, ITicketNFT {
    // Describes the fields of the signed message
    bytes32 private constant CHECK_IN_TYPEHASH =
        keccak256("CheckInRequest(uint256 ticketId,uint256 eventId,uint256 nonce,uint256 deadline,address validator)");

    // The only address that can mint tickets
    IEventManager public immutable eventManager;

    // The only address that can move tickets after minting
    address public marketplace;

    // The only address that can set the marketplace
    address private immutable _deployer;

    uint256 private _nextTicketId = 1;

    mapping(uint256 ticketId => TicketData ticket) private _tickets;

    // Used to stop a check-in signature from being used twice
    mapping(uint256 ticketId => uint256 nonce) private _nonces;

    // Allows only the EventManager to call the function
    modifier onlyEventManager() {
        if (msg.sender != address(eventManager)) {
            revert CallerIsNotEventManager(msg.sender);
        }
        _;
    }

    // Allows only the marketplace to call the function
    modifier onlyMarketplace() {
        if (msg.sender != marketplace) {
            revert CallerIsNotMarketplace(msg.sender);
        }
        _;
    }

    // Allows only a validator of this event to call the function
    modifier onlyAuthorizedValidator(uint256 eventId) {
        if (!eventManager.isAuthorizedValidator(eventId, msg.sender)) {
            revert CallerIsNotValidator(msg.sender);
        }
        _;
    }

    constructor(address eventManagerAddress) ERC721("TicketChain", "TICKET") EIP712("TicketChain", "1") {
        if (eventManagerAddress == address(0)) {
            revert ZeroEventManagerAddress();
        }
        eventManager = IEventManager(eventManagerAddress);
        _deployer = msg.sender;
    }

    // Saves the marketplace address, which can never be changed after that
    function setMarketplace(address marketplaceAddress) external {
        if (msg.sender != _deployer) {
            revert CallerIsNotDeployer(msg.sender);
        }
        if (marketplace != address(0)) {
            revert MarketplaceAlreadySet();
        }
        // A normal wallet address has no code
        if (marketplaceAddress.code.length == 0) {
            revert AddressIsNotContract(marketplaceAddress);
        }

        marketplace = marketplaceAddress;
        emit MarketplaceSet(marketplaceAddress);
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

    // Moves a sold ticket from the seller to the buyer
    function marketplaceTransfer(address from, address to, uint256 ticketId) external onlyMarketplace {
        // _transfer checks the current owner and the zero address
        _transfer(from, to, ticketId);
    }

    // Cancels a ticket, but the owner keeps the NFT
    function invalidateTicket(uint256 ticketId) external onlyEventManager {
        _requireTicketExists(ticketId);
        _requireTicketIsUsable(ticketId);

        _tickets[ticketId].invalidated = true;
        _nonces[ticketId] = _nonces[ticketId] + 1;

        emit TicketInvalidated(ticketId);
    }

    // Checks in a ticket at the entrance of the event
    // signature = the request signed by the ticket owner
    function validateTicket(CheckInRequest calldata request, bytes calldata signature)
        external
        onlyAuthorizedValidator(request.eventId)
    {
        _requireRequestIsCorrect(request);
        _requireOwnerSigned(request, signature);

        _tickets[request.ticketId].used = true;
        _nonces[request.ticketId] = _nonces[request.ticketId] + 1;

        emit TicketValidated(request.ticketId, msg.sender);
    }

    // Returns the hash that the ticket owner signs
    function hashCheckInRequest(CheckInRequest calldata request) public view returns (bytes32) {
        bytes32 structHash = keccak256(
            abi.encode(
                CHECK_IN_TYPEHASH, request.ticketId, request.eventId, request.nonce, request.deadline, request.validator
            )
        );
        // Adds the contract name, version, chain ID and contract address
        return _hashTypedDataV4(structHash);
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

    function _requireTicketIsUsable(uint256 ticketId) private view {
        if (_tickets[ticketId].used) {
            revert TicketAlreadyUsed(ticketId);
        }
        if (_tickets[ticketId].invalidated) {
            revert TicketAlreadyInvalidated(ticketId);
        }
    }

    function _requireResaleIsAllowed(uint256 ticketId) private view {
        uint256 eventId = _tickets[ticketId].eventId;
        if (!eventManager.isResaleAllowed(eventId)) {
            revert ResaleNotAllowed(eventId);
        }
    }

    function _requireRequestIsCorrect(CheckInRequest calldata request) private view {
        _requireTicketExists(request.ticketId);
        if (request.validator != msg.sender) {
            revert WrongValidator();
        }
        if (request.eventId != _tickets[request.ticketId].eventId) {
            revert WrongEvent();
        }
        _requireTicketIsUsable(request.ticketId);
        // EventManager checks the status and the time of the event
        if (!eventManager.isEventActive(request.eventId)) {
            revert EventNotActive(request.eventId);
        }
        if (block.timestamp > request.deadline) {
            revert RequestExpired();
        }
        if (request.nonce != _nonces[request.ticketId]) {
            revert WrongNonce();
        }
    }

    function _requireOwnerSigned(CheckInRequest calldata request, bytes calldata signature) private view {
        // recover finds the address that signed the hash
        address signer = ECDSA.recover(hashCheckInRequest(request), signature);
        if (signer != _ownerOf(request.ticketId)) {
            revert InvalidSignature();
        }
    }

    // OpenZeppelin calls this function for every mint, transfer and burn
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        // A new ticket has no owner yet, so an existing owner means this is not a mint
        address currentOwner = _ownerOf(tokenId);
        if (currentOwner != address(0)) {
            if (msg.sender != marketplace) {
                revert TransferNotAllowed();
            }
            _requireTicketIsUsable(tokenId);
            _requireResaleIsAllowed(tokenId);

            // A new nonce cancels the signatures of the previous owner
            _nonces[tokenId] = _nonces[tokenId] + 1;
        }

        return super._update(to, tokenId, auth);
    }
}
