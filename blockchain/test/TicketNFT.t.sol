// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {TicketNFT} from "../src/TicketNFT.sol";

// An empty contract that does not implement onERC721Received
// It is used to check that tickets cannot be sent to such contracts
contract ContractWithoutReceiver {}

contract TicketNFTTest is Test {
    uint256 private constant EVENT_ID = 7;
    uint256 private constant CATEGORY_ID = 2;
    uint256 private constant PRICE = 0.05 ether;

    // Test addresses
    // A simple address plays the role of the EventManager contract
    address private eventManager = makeAddr("eventManager");
    address private buyer = makeAddr("buyer");
    address private otherUser = makeAddr("otherUser");

    TicketNFT private ticketNFT;

    // Runs before each test, so every test starts with a new contract
    function setUp() public {
        ticketNFT = new TicketNFT(eventManager);
    }

    // Helper that mints one ticket for the buyer as the EventManager
    function _mintToBuyer() private returns (uint256) {
        vm.prank(eventManager);
        return ticketNFT.mintTicket(buyer, EVENT_ID, CATEGORY_ID, PRICE);
    }

    function test_NameAndSymbolAreCorrect() public view {
        assertEq(ticketNFT.name(), "TicketChain");
        assertEq(ticketNFT.symbol(), "TICKET");
    }

    function test_ConstructorRejectsZeroAddress() public {
        vm.expectRevert(TicketNFT.ZeroEventManagerAddress.selector);
        new TicketNFT(address(0));
    }

    function test_ConsecutiveMintsHaveDifferentIds() public {
        uint256 firstId = _mintToBuyer();
        uint256 secondId = _mintToBuyer();

        assertEq(firstId, 1);
        assertEq(secondId, 2);
    }

    function test_BuyerCannotMintDirectly() public {
        vm.expectRevert(abi.encodeWithSelector(TicketNFT.CallerIsNotEventManager.selector, buyer));
        vm.prank(buyer);
        ticketNFT.mintTicket(buyer, EVENT_ID, CATEGORY_ID, PRICE);
    }

    function test_OwnerAndBalanceAreCorrectAfterMint() public {
        uint256 ticketId = _mintToBuyer();

        assertEq(ticketNFT.ownerOf(ticketId), buyer);
        assertEq(ticketNFT.balanceOf(buyer), 1);
    }

    function test_MintEmitsTicketMinted() public {
        vm.expectEmit(true, true, true, true, address(ticketNFT));
        emit TicketNFT.TicketMinted(1, EVENT_ID, buyer);

        _mintToBuyer();
    }

    function test_GetTicketReturnsSavedData() public {
        uint256 ticketId = _mintToBuyer();

        TicketNFT.Ticket memory ticket = ticketNFT.getTicket(ticketId);

        assertEq(ticket.eventId, EVENT_ID);
        assertEq(ticket.categoryId, CATEGORY_ID);
        assertEq(ticket.originalPrice, PRICE);
    }

    function test_GetTicketRevertsForNonexistentId() public {
        uint256 missingId = 999;

        vm.expectRevert(abi.encodeWithSelector(TicketNFT.TicketDoesNotExist.selector, missingId));
        ticketNFT.getTicket(missingId);
    }

    function test_OwnerCannotTransferTicket() public {
        uint256 ticketId = _mintToBuyer();

        vm.expectRevert(TicketNFT.TransferNotAllowed.selector);
        vm.prank(buyer);
        ticketNFT.transferFrom(buyer, otherUser, ticketId);

        // The buyer still owns the ticket
        assertEq(ticketNFT.ownerOf(ticketId), buyer);
    }

    function test_MintToContractWithoutReceiverIsRejected() public {
        address receiver = address(new ContractWithoutReceiver());

        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, receiver));
        vm.prank(eventManager);
        ticketNFT.mintTicket(receiver, EVENT_ID, CATEGORY_ID, PRICE);
    }
}
