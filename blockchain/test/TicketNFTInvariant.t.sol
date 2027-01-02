// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {TicketNFT} from "../src/TicketNFT.sol";
import {ITicketNFT} from "../src/interfaces/ITicketNFT.sol";
import {MockEventManager} from "./mocks/MockEventManager.sol";
import {MockMarketplace} from "./mocks/MockMarketplace.sol";

// Foundry calls the functions of this contract in a random order
// The counters change only after a successful call
contract TicketHandler is Test {
    struct SavedRequest {
        ITicketNFT.CheckInRequest request;
        bytes signature;
    }

    uint256 public constant TICKET_COUNT = 3;
    uint256 private constant EVENT_ID = 7;

    TicketNFT public ticketNFT;
    MockEventManager private eventManager;
    MockMarketplace private marketplace;
    address private validator = makeAddr("validator");

    // Each user has the private key at the same index
    address[2] public users;
    uint256[2] private keys;

    bool private eventStarted;
    SavedRequest[] private savedRequests;

    // What happened to each ticket
    mapping(uint256 ticketId => uint256 count) public resales;
    mapping(uint256 ticketId => uint256 count) public refunds;
    mapping(uint256 ticketId => uint256 count) public checkIns;
    mapping(uint256 ticketId => address owner) public expectedOwner;

    constructor() {
        (users[0], keys[0]) = makeAddrAndKey("firstUser");
        (users[1], keys[1]) = makeAddrAndKey("secondUser");

        eventManager = new MockEventManager();
        ticketNFT = new TicketNFT(address(eventManager));
        marketplace = new MockMarketplace(ticketNFT);
        ticketNFT.setMarketplace(address(marketplace));
        eventManager.setValidatorAuthorized(true);
        eventManager.setResaleAllowed(true);

        // The first user owns all the tickets at the start
        for (uint256 i = 0; i < TICKET_COUNT; i++) {
            uint256 ticketId = eventManager.mint(ticketNFT, users[0], EVENT_ID, 1, 0.05 ether, "ipfs://ticket");
            expectedOwner[ticketId] = users[0];
        }
    }

    function resell(uint256 ticketId, uint256 userIndex) external {
        ticketId = _pickTicket(ticketId);
        address newOwner = users[_pickUser(userIndex)];

        try marketplace.sellTicket(expectedOwner[ticketId], newOwner, ticketId) {
            resales[ticketId]++;
            expectedOwner[ticketId] = newOwner;
        } catch {}
    }

    function refund(uint256 ticketId) external {
        ticketId = _pickTicket(ticketId);

        try eventManager.invalidate(ticketNFT, ticketId) {
            refunds[ticketId]++;
        } catch {}
    }

    // The request can become old before it is sent
    function signAndSaveRequest(uint256 ticketId, uint256 userIndex) external {
        savedRequests.push(_signRequest(_pickTicket(ticketId), _pickUser(userIndex)));
    }

    // The user can also be someone who does not own the ticket
    function checkInWithNewRequest(uint256 ticketId, uint256 userIndex) external returns (bool accepted) {
        return _sendRequest(_signRequest(_pickTicket(ticketId), _pickUser(userIndex)));
    }

    // The request stays in the list, so it can be sent many times
    function sendSavedRequest(uint256 index) external returns (bool accepted) {
        if (savedRequests.length == 0) return false;

        return _sendRequest(savedRequests[bound(index, 0, savedRequests.length - 1)]);
    }

    // Before the event only resale is allowed, during the event only check-in
    function switchEventPhase() external {
        eventStarted = !eventStarted;
        eventManager.setEventActive(eventStarted);
        eventManager.setResaleAllowed(!eventStarted);
    }

    function _pickTicket(uint256 number) private pure returns (uint256) {
        return bound(number, 1, TICKET_COUNT);
    }

    function _pickUser(uint256 number) private pure returns (uint256) {
        return bound(number, 0, 1);
    }

    function _signRequest(uint256 ticketId, uint256 userIndex) private view returns (SavedRequest memory) {
        // The request never expires, so it is not rejected because of the time
        ITicketNFT.CheckInRequest memory request = ITicketNFT.CheckInRequest({
            ticketId: ticketId,
            eventId: EVENT_ID,
            nonce: ticketNFT.getNonce(ticketId),
            deadline: type(uint256).max,
            validator: validator
        });
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(keys[userIndex], ticketNFT.hashCheckInRequest(request));
        return SavedRequest({request: request, signature: abi.encodePacked(r, s, v)});
    }

    function _sendRequest(SavedRequest memory saved) private returns (bool accepted) {
        vm.prank(validator);
        try ticketNFT.validateTicket(saved.request, saved.signature) {
            checkIns[saved.request.ticketId]++;
            return true;
        } catch {
            return false;
        }
    }
}

contract TicketNFTInvariantTest is Test {
    TicketHandler private handler;
    TicketNFT private ticketNFT;

    function setUp() public {
        handler = new TicketHandler();
        ticketNFT = handler.ticketNFT();

        // Without this line Foundry also calls the other contracts
        targetContract(address(handler));
    }

    /// forge-config: default.invariant.depth = 100
    function invariant_TicketIsUsedOrRefundedAtMostOnce() public view {
        for (uint256 ticketId = 1; ticketId <= handler.TICKET_COUNT(); ticketId++) {
            uint256 checkIns = handler.checkIns(ticketId);
            uint256 refunds = handler.refunds(ticketId);
            ITicketNFT.TicketData memory ticket = ticketNFT.getTicket(ticketId);

            assertLe(checkIns + refunds, 1);
            assertEq(ticket.used, checkIns == 1);
            assertEq(ticket.invalidated, refunds == 1);
        }
    }

    /// forge-config: default.invariant.depth = 100
    function invariant_NonceCountsSuccessfulActions() public view {
        for (uint256 ticketId = 1; ticketId <= handler.TICKET_COUNT(); ticketId++) {
            uint256 actions = handler.resales(ticketId) + handler.refunds(ticketId) + handler.checkIns(ticketId);

            assertEq(ticketNFT.getNonce(ticketId), actions);
        }
    }

    /// forge-config: default.invariant.depth = 100
    function invariant_OwnerIsTheExpectedOne() public view {
        for (uint256 ticketId = 1; ticketId <= handler.TICKET_COUNT(); ticketId++) {
            assertEq(ticketNFT.ownerOf(ticketId), handler.expectedOwner(ticketId));
        }
    }

    // Proves that the actions of the handler really work
    function test_HandlerActionsReallyHappen() public {
        // The first user signs for tickets 1 and 3, then sells ticket 1
        handler.signAndSaveRequest(1, 0);
        handler.signAndSaveRequest(3, 0);
        handler.resell(1, 1);
        assertEq(handler.resales(1), 1);
        assertEq(ticketNFT.ownerOf(1), handler.users(1));

        handler.refund(2);
        assertEq(handler.refunds(2), 1);
        assertTrue(ticketNFT.getTicket(2).invalidated);

        handler.switchEventPhase();

        // The request of the previous owner is old after the resale
        assertFalse(handler.sendSavedRequest(0));
        assertEq(handler.checkIns(1), 0);

        // The new owner can still check in
        assertTrue(handler.checkInWithNewRequest(1, 1));
        assertEq(handler.checkIns(1), 1);
        assertTrue(ticketNFT.getTicket(1).used);

        // The same saved request works only the first time
        assertTrue(handler.sendSavedRequest(1));
        assertFalse(handler.sendSavedRequest(1));
        assertEq(handler.checkIns(3), 1);
    }
}
