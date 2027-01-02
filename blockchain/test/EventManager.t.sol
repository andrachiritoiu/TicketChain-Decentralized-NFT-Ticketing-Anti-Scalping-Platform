pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {EventManager} from "../src/EventManager.sol";

contract EventManagerTest is Test {
    EventManager manager;
    address organizer = address(0xA11CE);
    bytes32 role;

    event EventCreated(uint256 indexed eventId, address indexed organizer, uint256 startTime, uint256 endTime);

    function setUp() public {
        vm.warp(100);
        manager = new EventManager();
        role = manager.ORGANIZER_ROLE();
        // administratorul acorda rolul de organizator
        manager.grantRole(role, organizer);
    }

    function testCreateAndRead() public {
        assertEq(manager.getEventCount(), 0);
        // verificam emiterea evenimentului EventCreated
        vm.expectEmit(true, true, false, true, address(manager));
        emit EventCreated(1, organizer, 101, 102);
        vm.prank(organizer);
        uint256 id = manager.createEvent(101, 102, 500, "ipfs://first");
        assertEq(id, 1);
        vm.prank(organizer);
        assertEq(manager.createEvent(200, 300, 0, "ipfs://second"), 2);
        assertEq(manager.getEventCount(), 2);
        // verificam datele primului eveniment
        EventManager.EventData memory item = manager.getEvent(id);
        assertEq(item.organizer, organizer);
        assertEq(item.startTime, 101);
        assertEq(item.endTime, 102);
        assertEq(item.resaleMarkupBps, 500);
        assertEq(item.escrowBalance, 0);
        assertEq(item.metadataURI, "ipfs://first");
        assertEq(uint8(item.status), uint8(EventManager.EventStatus.Scheduled));
        assertEq(manager.getEvent(2).metadataURI, "ipfs://second");
    }

    function testInvalidDates() public {
        // organizatorul incearca sa creeze evenimente cu date invalide
        vm.startPrank(organizer);
        vm.expectRevert(EventManager.InvalidStartTime.selector);
        manager.createEvent(99, 102, 0, "");
        vm.expectRevert(EventManager.InvalidStartTime.selector);
        manager.createEvent(100, 102, 0, "");
        vm.expectRevert(EventManager.InvalidEndTime.selector);
        manager.createEvent(102, 102, 0, "");
        vm.expectRevert(EventManager.InvalidEndTime.selector);
        manager.createEvent(102, 101, 0, "");
        vm.stopPrank();
        assertEq(manager.getEventCount(), 0);
    }

    function testMissingEvents() public {
        // verificam doua ID-uri inexistente
        for (uint256 id = 0; id <= 1; ++id) {
            vm.expectRevert(abi.encodeWithSelector(EventManager.EventNotFound.selector, id));
            manager.getEvent(id);
        }
    }

    function testRevokedOrganizerCannotCreate() public {
        // administratorul retrage rolul de organizator
        manager.revokeRole(role, organizer);
        vm.expectRevert(
            abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, organizer, role)
        );
        vm.prank(organizer);
        manager.createEvent(101, 102, 0, "");
        assertEq(manager.getEventCount(), 0);
    }

    function testIsEventActive() public {
        vm.prank(organizer);
        uint256 eventId = manager.createEvent(200, 300, 1000, "ipfs://concert");

        // inainte de eveniment
        assertFalse(manager.isEventActive(eventId));

        // la inceputul evenimentului
        vm.warp(200);
        assertTrue(manager.isEventActive(eventId));

        // in timpul evenimentului
        vm.warp(250);
        assertTrue(manager.isEventActive(eventId));

        // la finalul evenimentului
        vm.warp(300);
        assertFalse(manager.isEventActive(eventId));
    }

    function testIsResaleAllowed() public {
        vm.prank(organizer);
        uint256 eventId = manager.createEvent(200, 300, 1000, "ipfs://concert");

        // inainte de eveniment
        assertTrue(manager.isResaleAllowed(eventId));

        // la inceputul evenimentului
        vm.warp(200);
        assertFalse(manager.isResaleAllowed(eventId));

        // in timpul evenimentului
        vm.warp(250);
        assertFalse(manager.isResaleAllowed(eventId));

        // la finalul evenimentului
        vm.warp(300);
        assertFalse(manager.isResaleAllowed(eventId));
    }

    function testAuthorizeValidator() public {
        address validator = makeAddr("validator");

        vm.prank(organizer);
        uint256 eventId = manager.createEvent(200, 300, 1000, "ipfs://concert");

        assertFalse(manager.isAuthorizedValidator(eventId, validator));

        vm.prank(organizer);
        // organizatorul autorizeaza validatorul
        manager.setValidator(eventId, validator, true);
        assertTrue(manager.isAuthorizedValidator(eventId, validator));
    }

    function testRevokeValidator() public{
        address validator = makeAddr("validator");

        vm.prank(organizer);
        uint256 eventId = manager.createEvent(200, 300, 1000, "ipfs://concert");

        vm.prank(organizer);
        // organizatorul autorizeaza validatorul
        manager.setValidator(eventId, validator, true);
        assertTrue(manager.isAuthorizedValidator(eventId, validator));

        vm.prank(organizer);
        // organizatorul retrage permisiunea validatorului
        manager.setValidator(eventId, validator, false);
        assertFalse(manager.isAuthorizedValidator(eventId, validator));
    }

    function testAnotherOrganizerCannotSetValidator() public{
        address organizer2 = makeAddr("organizer2");
        manager.grantRole(role, organizer2);

        address validator = makeAddr("validator");

        vm.prank(organizer);
        uint256 eventId = manager.createEvent(200, 300, 1000, "ipfs://concert");

        // al doilea organizator incearca sa modifice evenimentul primului
        vm.prank(organizer2);
        vm.expectRevert(EventManager.NotEventOrganizer.selector);
        // organizatorul autorizeaza validatorul
        manager.setValidator(eventId, validator, true);
    }

    function testInvalidValidatorAddress() public {

        vm.prank(organizer);
        uint256 eventId = manager.createEvent(200, 300, 1000, "ipfs://concert");

        // contractul respinge adresa zero
        vm.expectRevert(EventManager.InvalidValidatorAddress.selector);
        vm.prank(organizer);
        manager.setValidator(eventId, address(0), true);
    }

    function testValidatorOnlyForSpecificEvent() public{
        address validator = makeAddr("validator");

        vm.prank(organizer);
        uint256 eventId1 = manager.createEvent(200, 300, 1000, "ipfs://concert");
        vm.prank(organizer);
        uint256 eventId2 = manager.createEvent(200, 300, 1000, "ipfs://concert");

        vm.prank(organizer);
        // organizatorul acorda acces doar la primul eveniment
        manager.setValidator(eventId1,validator,true);

        assertTrue(manager.isAuthorizedValidator(eventId1,validator));
        // validatorul nu are acces la al doilea eveniment
        assertFalse(manager.isAuthorizedValidator(eventId2,validator));
    }

    function testRevokedOrganizerCannotSetValidator() public{
        address validator = makeAddr("validator");
        vm.prank(organizer);
        uint256 eventId = manager.createEvent(200, 300, 1000, "ipfs://concert");

        // administratorul retrage rolul de organizator
        manager.revokeRole(role, organizer);

        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector,organizer,role));

        vm.prank(organizer);
        // fostul organizator incearca sa autorizeze validatorul
        manager.setValidator(eventId, validator, true);

        assertFalse(manager.isAuthorizedValidator(eventId, validator));

    }
}
