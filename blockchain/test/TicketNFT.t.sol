// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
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
    address private buyer;
    address private otherUser;
    address private operator = makeAddr("operator");
    address private validator = makeAddr("validator");

    // Private keys used to sign the check-in requests
    uint256 private buyerKey;
    uint256 private otherUserKey;

    // The mock plays the role of the EventManager contract
    MockEventManager private eventManager;
    TicketNFT private ticketNFT;
    MockMarketplace private marketplace;

    // Runs before each test, so every test starts with a new contract
    function setUp() public {
        (buyer, buyerKey) = makeAddrAndKey("buyer");
        (otherUser, otherUserKey) = makeAddrAndKey("otherUser");

        eventManager = new MockEventManager();
        ticketNFT = new TicketNFT(address(eventManager));
        marketplace = new MockMarketplace(ticketNFT);

        // The test contract is the deployer of TicketNFT
        ticketNFT.setMarketplace(address(marketplace));
        eventManager.setResaleAllowed(true);
        eventManager.setEventActive(true);
        eventManager.setValidatorAuthorized(true);
    }

    // Helper that mints one ticket for the buyer as the EventManager
    function _mintToBuyer() private returns (uint256) {
        return eventManager.mint(ticketNFT, buyer, EVENT_ID, CATEGORY_ID, PRICE, URI);
    }

    // Helper that creates a correct check-in request
    function _createRequest(uint256 ticketId) private view returns (ITicketNFT.CheckInRequest memory) {
        return ITicketNFT.CheckInRequest({
            ticketId: ticketId,
            eventId: EVENT_ID,
            nonce: ticketNFT.getNonce(ticketId),
            deadline: block.timestamp + 5 minutes,
            validator: validator
        });
    }

    // Helper that signs a request with a private key
    function _signRequest(ITicketNFT.CheckInRequest memory request, uint256 privateKey)
        private
        view
        returns (bytes memory)
    {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, ticketNFT.hashCheckInRequest(request));
        return abi.encodePacked(r, s, v);
    }

    // Helper that sends a request as the validator
    function _sendRequest(ITicketNFT.CheckInRequest memory request, bytes memory signature) private {
        vm.prank(validator);
        ticketNFT.validateTicket(request, signature);
    }

    // Helper that does a complete check-in for a ticket of the buyer
    function _checkInBuyer(uint256 ticketId) private {
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        _sendRequest(request, _signRequest(request, buyerKey));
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

    function test_CheckInMarksTicketAsUsed() public {
        uint256 ticketId = _mintToBuyer();

        _checkInBuyer(ticketId);

        assertTrue(ticketNFT.getTicket(ticketId).used);
    }

    function test_CheckInIncreasesNonce() public {
        uint256 ticketId = _mintToBuyer();

        _checkInBuyer(ticketId);

        assertEq(ticketNFT.getNonce(ticketId), 1);
    }

    function test_CheckInEmitsTicketValidated() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);

        vm.expectEmit(true, true, true, true, address(ticketNFT));
        emit ITicketNFT.TicketValidated(ticketId, validator);

        _sendRequest(request, signature);
    }

    function test_NewOwnerCanCheckInAfterResale() public {
        uint256 ticketId = _mintToBuyer();
        marketplace.sellTicket(buyer, otherUser, ticketId);

        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        _sendRequest(request, _signRequest(request, otherUserKey));

        assertTrue(ticketNFT.getTicket(ticketId).used);
    }

    function test_RequestHashFollowsEIP712() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);

        bytes32 domainHash = keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"),
                keccak256("TicketChain"),
                keccak256("1"),
                block.chainid,
                address(ticketNFT)
            )
        );
        bytes32 requestHash = keccak256(
            abi.encode(
                keccak256(
                    "CheckInRequest(uint256 ticketId,uint256 eventId,uint256 nonce,uint256 deadline,address validator)"
                ),
                request.ticketId,
                request.eventId,
                request.nonce,
                request.deadline,
                request.validator
            )
        );
        // Every EIP-712 message starts with these two bytes
        bytes32 expectedHash = keccak256(abi.encodePacked(hex"1901", domainHash, requestHash));

        assertEq(ticketNFT.hashCheckInRequest(request), expectedHash);
    }

    function test_SignatureFromAnotherUserIsRejected() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, otherUserKey);

        vm.expectRevert(ITicketNFT.InvalidSignature.selector);
        _sendRequest(request, signature);
    }

    function test_SignatureWithWrongLengthIsRejected() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory shortSignature = hex"1234";

        vm.expectRevert(abi.encodeWithSelector(ECDSA.ECDSAInvalidSignatureLength.selector, 2));
        _sendRequest(request, shortSignature);
    }

    function test_SignatureForAnotherTicketIsRejected() public {
        uint256 firstId = _mintToBuyer();
        uint256 secondId = _mintToBuyer();
        bytes memory firstSignature = _signRequest(_createRequest(firstId), buyerKey);
        ITicketNFT.CheckInRequest memory secondRequest = _createRequest(secondId);

        vm.expectRevert(ITicketNFT.InvalidSignature.selector);
        _sendRequest(secondRequest, firstSignature);
    }

    function test_SignatureForAnotherContractIsRejected() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        TicketNFT otherTicketNFT = new TicketNFT(address(eventManager));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(buyerKey, otherTicketNFT.hashCheckInRequest(request));

        vm.expectRevert(ITicketNFT.InvalidSignature.selector);
        _sendRequest(request, abi.encodePacked(r, s, v));
    }

    function test_SignatureForAnotherChainIsRejected() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);
        vm.chainId(block.chainid + 1);

        vm.expectRevert(ITicketNFT.InvalidSignature.selector);
        _sendRequest(request, signature);
    }

    function test_RequestForAnotherEventIsRejected() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        request.eventId = EVENT_ID + 1;
        bytes memory signature = _signRequest(request, buyerKey);

        vm.expectRevert(ITicketNFT.WrongEvent.selector);
        _sendRequest(request, signature);
    }

    function test_CheckInRevertsForNonexistentId() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        request.ticketId = 999;
        bytes memory signature = _signRequest(request, buyerKey);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketDoesNotExist.selector, 999));
        _sendRequest(request, signature);
    }

    function test_RequestIsAcceptedAtDeadline() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);

        vm.warp(request.deadline);
        _sendRequest(request, signature);

        assertTrue(ticketNFT.getTicket(ticketId).used);
    }

    function test_RequestIsRejectedAfterDeadline() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);
        vm.warp(request.deadline + 1);

        vm.expectRevert(ITicketNFT.RequestExpired.selector);
        _sendRequest(request, signature);
    }

    function test_AnotherValidatorCannotUseRequest() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);

        // The mock authorizes every address, so this validator is authorized too
        address otherValidator = makeAddr("otherValidator");

        vm.expectRevert(ITicketNFT.WrongValidator.selector);
        vm.prank(otherValidator);
        ticketNFT.validateTicket(request, signature);
    }

    function test_RevokedValidatorIsRejected() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);
        eventManager.setValidatorAuthorized(false);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.CallerIsNotValidator.selector, validator));
        _sendRequest(request, signature);
    }

    function test_CheckInIsRejectedWhenEventIsNotActive() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);
        eventManager.setEventActive(false);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.EventNotActive.selector, EVENT_ID));
        _sendRequest(request, signature);
    }

    function test_SameQRCodeCannotBeUsedTwice() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);
        _sendRequest(request, signature);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketAlreadyUsed.selector, ticketId));
        _sendRequest(request, signature);
    }

    function test_UsedTicketIsRejectedWithNewSignature() public {
        uint256 ticketId = _mintToBuyer();
        _checkInBuyer(ticketId);

        // The new request has the current nonce
        ITicketNFT.CheckInRequest memory newRequest = _createRequest(ticketId);
        bytes memory newSignature = _signRequest(newRequest, buyerKey);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketAlreadyUsed.selector, ticketId));
        _sendRequest(newRequest, newSignature);
    }

    function test_OldSignatureIsRejectedAfterResale() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);
        marketplace.sellTicket(buyer, otherUser, ticketId);

        vm.expectRevert(ITicketNFT.WrongNonce.selector);
        _sendRequest(request, signature);
    }

    function test_PreviousOwnerCannotSignAfterResale() public {
        uint256 ticketId = _mintToBuyer();
        marketplace.sellTicket(buyer, otherUser, ticketId);

        // The nonce is correct, but the buyer is no longer the owner
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);

        vm.expectRevert(ITicketNFT.InvalidSignature.selector);
        _sendRequest(request, signature);
    }

    function test_OldSignatureIsRejectedAfterTicketReturns() public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);
        marketplace.sellTicket(buyer, otherUser, ticketId);
        marketplace.sellTicket(otherUser, buyer, ticketId);

        vm.expectRevert(ITicketNFT.WrongNonce.selector);
        _sendRequest(request, signature);
    }

    function test_UsedTicketCannotBeSold() public {
        uint256 ticketId = _mintToBuyer();
        _checkInBuyer(ticketId);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketAlreadyUsed.selector, ticketId));
        marketplace.sellTicket(buyer, otherUser, ticketId);
    }

    function test_UsedTicketCannotBeInvalidated() public {
        uint256 ticketId = _mintToBuyer();
        _checkInBuyer(ticketId);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketAlreadyUsed.selector, ticketId));
        eventManager.invalidate(ticketNFT, ticketId);
    }

    function test_InvalidatedTicketCannotCheckIn() public {
        uint256 ticketId = _mintToBuyer();
        eventManager.invalidate(ticketNFT, ticketId);
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);

        vm.expectRevert(abi.encodeWithSelector(ITicketNFT.TicketAlreadyInvalidated.selector, ticketId));
        _sendRequest(request, signature);
    }

    function testFuzz_OnlyOwnerKeyCanCheckIn(uint256 randomKey) public {
        // Only the numbers from 1 to SECP256K1_ORDER - 1 are valid private keys
        randomKey = bound(randomKey, 1, SECP256K1_ORDER - 1);
        vm.assume(vm.addr(randomKey) != buyer);

        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, randomKey);

        vm.expectRevert(ITicketNFT.InvalidSignature.selector);
        _sendRequest(request, signature);

        assertFalse(ticketNFT.getTicket(ticketId).used);
    }

    function testFuzz_DeadlineCannotBeChangedAfterSigning(uint256 newDeadline) public {
        uint256 ticketId = _mintToBuyer();
        ITicketNFT.CheckInRequest memory request = _createRequest(ticketId);
        bytes memory signature = _signRequest(request, buyerKey);

        // The new deadline is not expired, so only the signature is wrong
        newDeadline = bound(newDeadline, block.timestamp, type(uint256).max);
        vm.assume(newDeadline != request.deadline);
        request.deadline = newDeadline;

        vm.expectRevert(ITicketNFT.InvalidSignature.selector);
        _sendRequest(request, signature);

        assertFalse(ticketNFT.getTicket(ticketId).used);
    }

    function testFuzz_OperatorCannotTransfer(address randomOperator) public {
        vm.assume(randomOperator != address(0));
        vm.assume(randomOperator != buyer);
        vm.assume(randomOperator != address(marketplace));

        // Resale is allowed in setUp, so only the caller is the problem
        uint256 ticketId = _mintToBuyer();
        vm.prank(buyer);
        ticketNFT.setApprovalForAll(randomOperator, true);

        vm.startPrank(randomOperator);

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        ticketNFT.transferFrom(buyer, otherUser, ticketId);

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        ticketNFT.safeTransferFrom(buyer, otherUser, ticketId);

        vm.expectRevert(ITicketNFT.TransferNotAllowed.selector);
        ticketNFT.safeTransferFrom(buyer, otherUser, ticketId, "");

        vm.stopPrank();
        assertEq(ticketNFT.ownerOf(ticketId), buyer);
    }
}
