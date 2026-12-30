// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IEventManager} from "../../src/interfaces/IEventManager.sol";
import {ITicketNFT} from "../../src/interfaces/ITicketNFT.sol";

// A simple EventManager used only in tests
// It gives the same answers for every event
contract MockEventManager is IEventManager {
    bool private _eventActive;
    bool private _resaleAllowed;
    bool private _validatorAuthorized;

    function setEventActive(bool value) external {
        _eventActive = value;
    }

    function setResaleAllowed(bool value) external {
        _resaleAllowed = value;
    }

    function setValidatorAuthorized(bool value) external {
        _validatorAuthorized = value;
    }

    function isEventActive(uint256) external view returns (bool) {
        return _eventActive;
    }

    function isResaleAllowed(uint256) external view returns (bool) {
        return _resaleAllowed;
    }

    function isAuthorizedValidator(uint256, address) external view returns (bool) {
        return _validatorAuthorized;
    }

    // TicketNFT sees this contract as the caller
    function mint(
        ITicketNFT ticketNFT,
        address to,
        uint256 eventId,
        uint256 categoryId,
        uint256 originalPrice,
        string calldata uri
    ) external returns (uint256) {
        return ticketNFT.mintTicket(to, eventId, categoryId, originalPrice, uri);
    }

    function invalidate(ITicketNFT ticketNFT, uint256 ticketId) external {
        ticketNFT.invalidateTicket(ticketId);
    }
}
