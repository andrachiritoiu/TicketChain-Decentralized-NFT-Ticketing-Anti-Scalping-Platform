// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ITicketNFT} from "../../src/interfaces/ITicketNFT.sol";

// A simple marketplace used only in tests
contract MockMarketplace {
    ITicketNFT private immutable _ticketNFT;

    constructor(ITicketNFT ticketNFT) {
        _ticketNFT = ticketNFT;
    }

    // TicketNFT sees this contract as the caller
    function sellTicket(address from, address to, uint256 ticketId) external {
        _ticketNFT.marketplaceTransfer(from, to, ticketId);
    }
}
