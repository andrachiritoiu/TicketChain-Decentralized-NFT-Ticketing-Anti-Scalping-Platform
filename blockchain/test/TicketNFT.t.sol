// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {TicketNFT} from "../src/TicketNFT.sol";
import {ITicketNFT} from "../src/interfaces/ITicketNFT.sol";
import {MockEventManager} from "./mocks/MockEventManager.sol";
import {MockMarketplace} from "./mocks/MockMarketplace.sol";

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
    address private operator = makeAddr("operator");

    // The mock plays the role of the EventManager contract
    MockEventManager private eventManager;
    TicketNFT private ticketNFT;
    MockMarketplace private marketplace;

    // Runs before each test, so every test starts with a new contract
    function setUp() public {
        eventManager = new MockEventManager();
        ticketNFT = new TicketNFT(address(eventManager));
        marketplace = new MockMarketplace(ticketNFT);

        // The test contract is the deployer of TicketNFT
        ticketNFT.setMarketplace(address(marketplace));
        eventManager.setResaleAllowed(true);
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

    function test_SetMarketplaceSavesAddress() public {
        TicketNFT newTicketNFT = new TicketNFT(address(eventManager));

        newTicketNFT.setMarketplace(address(marketplace));

        assertEq(newTicketNFT.marketplace(), address(marketplace));
    }

    function test_SetMarketplaceEmitsMarketplaceSet() public {
        TicketNFT newTicketNFT = new TicketNFT(address(eventManager));

        vm.expectEmit(true, true, true, true, address(newTicketNFT));
        emit ITicketNFT.MarketplaceSet(address(marketplace));

        newTicketNFT.setMarketplace(address(marketplace));
    }

    function test_MarketplaceCannotBeSetTwice() public {
        MockMarketplace otherMarketplace = new MockMarketplace(ticketNFT);

        vm.expectRevert(ITicketNFT.MarketplaceAlreadySet.selector);
        ticketNFT.setMarketplace(address(otherMarketplace));
    }

    function test_OnlyDeployerCanSetMarketplace() public {
        TicketNFT newTicketNFT = new TicketNFT(address(eventManager));

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.CallerIsNotDeployer.selector, otherUser));
        vm.prank(otherUser);
        newTicketNFT.setMarketplace(address(marketplace));
    }

    function test_SetMarketplaceRejectsAddressWithoutCode() public {
        TicketNFT newTicketNFT = new TicketNFT(address(eventManager));

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.AddressIsNotContract.selector, otherUser));
        newTicketNFT.setMarketplace(otherUser);
    }

    function test_OwnerCannotCallMarketplaceTransfer() public {
        uint256 ticketId = _mintToBuyer();

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.CallerIsNotMarketplace.selector, buyer));
        vm.prank(buyer);
        ticketNFT.marketplaceTransfer(buyer, otherUser, ticketId);
    }

    function test_DeployerCannotCallMarketplaceTransfer() public {
        uint256 ticketId = _mintToBuyer();

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.CallerIsNotMarketplace.selector, address(this)));
        ticketNFT.marketplaceTransfer(buyer, otherUser, ticketId);
    }

    function test_PreviousOwnerCannotSellTicket() public {
        uint256 ticketId = _mintToBuyer();
        marketplace.sellTicket(buyer, otherUser, ticketId);

        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721IncorrectOwner.selector, buyer, ticketId, otherUser));
        marketplace.sellTicket(buyer, operator, ticketId);
    }

    function test_ResaleToZeroAddressIsRejected() public {
        uint256 ticketId = _mintToBuyer();

        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InvalidReceiver.selector, address(0)));
        marketplace.sellTicket(buyer, address(0), ticketId);
    }

    function test_ResaleOfNonexistentTicketIsRejected() public {
        uint256 missingId = 999;

        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, missingId));
        marketplace.sellTicket(buyer, otherUser, missingId);
    }

    function test_ResaleIsRejectedWhenNotAllowed() public {
        uint256 ticketId = _mintToBuyer();
        eventManager.setResaleAllowed(false);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.ResaleNotAllowed.selector, EVENT_ID));
        marketplace.sellTicket(buyer, otherUser, ticketId);
    }

    function test_ResaleOfInvalidatedTicketIsRejected() public {
        uint256 ticketId = _mintToBuyer();
        eventManager.invalidate(ticketNFT, ticketId);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketAlreadyInvalidated.selector, ticketId));
        marketplace.sellTicket(buyer, otherUser, ticketId);
    }

    function test_ResaleChangesOwner() public {
        uint256 ticketId = _mintToBuyer();

        marketplace.sellTicket(buyer, otherUser, ticketId);

        assertEq(ticketNFT.ownerOf(ticketId), otherUser);
    }

    function test_ResaleIncreasesNonce() public {
        uint256 ticketId = _mintToBuyer();

        marketplace.sellTicket(buyer, otherUser, ticketId);

        assertEq(ticketNFT.getNonce(ticketId), 1);
    }

    function test_ResaleKeepsOriginalPrice() public {
        uint256 ticketId = _mintToBuyer();

        marketplace.sellTicket(buyer, otherUser, ticketId);

        assertEq(ticketNFT.getTicket(ticketId).originalPrice, PRICE);
    }

    function test_ApprovedOperatorCannotUseTransferFrom() public {
        uint256 ticketId = _mintToBuyer();
        vm.prank(buyer);
        ticketNFT.approve(operator, ticketId);

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        vm.prank(operator);
        ticketNFT.transferFrom(buyer, otherUser, ticketId);
    }

    function test_ApprovedOperatorCannotUseSafeTransferFrom() public {
        uint256 ticketId = _mintToBuyer();
        vm.prank(buyer);
        ticketNFT.approve(operator, ticketId);

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        vm.prank(operator);
        ticketNFT.safeTransferFrom(buyer, otherUser, ticketId);
    }

    function test_OperatorForAllCannotUseTransferFrom() public {
        uint256 ticketId = _mintToBuyer();
        vm.prank(buyer);
        ticketNFT.setApprovalForAll(operator, true);

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        vm.prank(operator);
        ticketNFT.transferFrom(buyer, otherUser, ticketId);
    }

    function test_OperatorForAllCannotUseSafeTransferFrom() public {
        uint256 ticketId = _mintToBuyer();
        vm.prank(buyer);
        ticketNFT.setApprovalForAll(operator, true);

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        vm.prank(operator);
        ticketNFT.safeTransferFrom(buyer, otherUser, ticketId);
    }

    function test_InvalidateSavesState() public {
        uint256 ticketId = _mintToBuyer();

        eventManager.invalidate(ticketNFT, ticketId);

        assertTrue(ticketNFT.getTicket(ticketId).invalidated);
        assertEq(ticketNFT.getNonce(ticketId), 1);
        // The NFT is not burned
        assertEq(ticketNFT.ownerOf(ticketId), buyer);
    }

    function test_InvalidateEmitsTicketInvalidated() public {
        uint256 ticketId = _mintToBuyer();

        vm.expectEmit(true, true, true, true, address(ticketNFT));
        emit ITicketNFT.TicketInvalidated(ticketId);

        eventManager.invalidate(ticketNFT, ticketId);
    }

    function test_OwnerCannotInvalidateTicket() public {
        uint256 ticketId = _mintToBuyer();

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.CallerIsNotEventManager.selector, buyer));
        vm.prank(buyer);
        ticketNFT.invalidateTicket(ticketId);
    }

    function test_TicketCannotBeInvalidatedTwice() public {
        uint256 ticketId = _mintToBuyer();
        eventManager.invalidate(ticketNFT, ticketId);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketAlreadyInvalidated.selector, ticketId));
        eventManager.invalidate(ticketNFT, ticketId);
    }

    function test_InvalidateRevertsForNonexistentId() public {
        uint256 missingId = 999;

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketDoesNotExist.selector, missingId));
        eventManager.invalidate(ticketNFT, missingId);
    }
}
