// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {TicketNFT} from "../src/TicketNFT.sol";
import {ITicketNFT} from "../src/interfaces/ITicketNFT.sol";
import {MockEventManager} from "./mocks/MockEventManager.sol";

// An empty contract that does not implement onERC721Received
// It is used to check that tickets cannot be sent to such contracts
contract ContractWithoutReceiver {}

contract TicketNFTTest is Test {
    uint256 private constant EVENT_ID = 7;
    uint256 private constant CATEGORY_ID = 2;
    uint256 private constant PRICE = 0.05 ether;
    string private constant URI = "ipfs://ticket-metadata";

    // Test addresses
    address private buyer = makeAddr("buyer");
    address private otherUser = makeAddr("otherUser");

    // The mock plays the role of the EventManager contract
    MockEventManager private eventManager;
    TicketNFT private ticketNFT;

    // Runs before each test, so every test starts with a new contract
    function setUp() public {
        eventManager = new MockEventManager();
        ticketNFT = new TicketNFT(address(eventManager));
    }

    // Helper that mints one ticket for the buyer as the EventManager
    function _mintToBuyer() private returns (uint256) {
        return eventManager.mint(ticketNFT, buyer, EVENT_ID, CATEGORY_ID, PRICE, URI);
    }

    function test_NameAndSymbolAreCorrect() public view {
        assertEq(ticketNFT.name(), "TicketChain");
        assertEq(ticketNFT.symbol(), "TICKET");
    }

    function test_ConstructorRejectsZeroAddress() public {
        vm.expectRevert(ITicketNFT.ZeroEventManagerAddress.selector);
        new TicketNFT(address(0));
    }

    function test_ConsecutiveMintsHaveDifferentIds() public {
        uint256 firstId = _mintToBuyer();
        uint256 secondId = _mintToBuyer();

        assertEq(firstId, 1);
        assertEq(secondId, 2);
    }

    function test_BuyerCannotMintDirectly() public {
        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.CallerIsNotEventManager.selector, buyer));
        vm.prank(buyer);
        ticketNFT.mintTicket(buyer, EVENT_ID, CATEGORY_ID, PRICE, URI);
    }

    function test_OwnerAndBalanceAreCorrectAfterMint() public {
        uint256 ticketId = _mintToBuyer();

        assertEq(ticketNFT.ownerOf(ticketId), buyer);
        assertEq(ticketNFT.balanceOf(buyer), 1);
    }

    function test_MintEmitsTicketMinted() public {
        vm.expectEmit(true, true, true, true, address(ticketNFT));
        emit ITicketNFT.TicketMinted(1, EVENT_ID, buyer);

        _mintToBuyer();
    }

    function test_GetTicketReturnsSavedData() public {
        uint256 ticketId = _mintToBuyer();

        ITicketNFT.TicketData memory ticket = ticketNFT.getTicket(ticketId);

        assertEq(ticket.eventId, EVENT_ID);
        assertEq(ticket.categoryId, CATEGORY_ID);
        assertEq(ticket.originalPrice, PRICE);
    }

    function test_GetTicketRevertsForNonexistentId() public {
        uint256 missingId = 999;

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketDoesNotExist.selector, missingId));
        ticketNFT.getTicket(missingId);
    }

    function test_OwnerCannotTransferTicket() public {
        uint256 ticketId = _mintToBuyer();

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        vm.prank(buyer);
        ticketNFT.transferFrom(buyer, otherUser, ticketId);

        // The buyer still owns the ticket
        assertEq(ticketNFT.ownerOf(ticketId), buyer);
    }

    function test_MintToContractWithoutReceiverIsRejected() public {
        address receiver = address(new ContractWithoutReceiver());

        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, receiver));
        eventManager.mint(ticketNFT, receiver, EVENT_ID, CATEGORY_ID, PRICE, URI);
    }

    function test_NewTicketIsNotUsed() public {
        uint256 ticketId = _mintToBuyer();

        assertFalse(ticketNFT.getTicket(ticketId).used);
    }

    function test_NewTicketIsNotInvalidated() public {
        uint256 ticketId = _mintToBuyer();

        assertFalse(ticketNFT.getTicket(ticketId).invalidated);
    }

    function test_NonceStartsAtZero() public {
        uint256 ticketId = _mintToBuyer();

        assertEq(ticketNFT.getNonce(ticketId), 0);
    }

    function test_TokenURIIsCorrect() public {
        uint256 ticketId = _mintToBuyer();

        assertEq(ticketNFT.tokenURI(ticketId), URI);
    }

    function test_TokenURIRevertsForNonexistentId() public {
        uint256 missingId = 999;

        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, missingId));
        ticketNFT.tokenURI(missingId);
    }

    function test_GetNonceRevertsForNonexistentId() public {
        uint256 missingId = 999;

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketDoesNotExist.selector, missingId));
        ticketNFT.getNonce(missingId);
    }
}
