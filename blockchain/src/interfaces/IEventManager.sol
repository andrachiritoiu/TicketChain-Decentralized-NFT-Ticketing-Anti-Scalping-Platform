// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// The questions that other contracts can ask the EventManager
interface IEventManager {
    function isEventActive(uint256 eventId) external view returns (bool);

    function isResaleAllowed(uint256 eventId) external view returns (bool);

    // Validators check the tickets at the entrance of the event
    function isAuthorizedValidator(uint256 eventId, address validator) external view returns (bool);
}
