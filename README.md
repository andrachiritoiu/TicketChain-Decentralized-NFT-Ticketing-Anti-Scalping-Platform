# TicketChain

**Decentralized NFT Ticketing & Anti-Scalping Platform**

TicketChain is a Web3 application designed to simplify event ticketing through Ethereum smart contracts. Tickets are issued as ERC-721 NFTs, allowing users to verify ownership, purchase and resell tickets under transparent rules, and validate access using digital signatures.

The project aims to reduce ticket fraud, prevent unauthorized NFT transfers, limit excessive resale prices, and provide a transparent refund mechanism for cancelled events.

> **Project status:** Planned / under development. The features and architecture described below represent the intended implementation.

## Features

- **Event management:** Organizers can create events, configure ticket categories, prices and availability, and authorize ticket validators.
- **NFT ticketing:** Users can purchase unique ERC-721 tickets with ETH and manage them directly through their wallets.
- **Anti-scalping marketplace:** Tickets can only be resold through the authorized marketplace, which enforces a maximum resale price based on the original ticket price.
- **Secure ticket validation:** Temporary QR codes and EIP-712 digital signatures are used to verify ownership and prevent unauthorized or repeated check-ins through nonces, expiration times and on-chain validation.
- **Escrow and refunds:** Ticket revenue is held in smart contracts until the event is completed. If an event is cancelled, eligible ticket holders can claim and withdraw the reserved ticket value.
- **Decentralized storage:** Event images and NFT metadata are stored on IPFS.
- **Web3 integration:** MetaMask wallet connection, account balance, gas estimation, transaction status handling and blockchain event monitoring.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Smart contracts | Solidity, OpenZeppelin Contracts |
| Blockchain development | Foundry (Forge, Cast, Anvil) |
| Blockchain networks | Local Anvil, Ethereum Sepolia |
| NFT standard | ERC-721 |
| Digital signatures | EIP-712, ECDSA |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Web3 integration | ethers.js, MetaMask |
| Decentralized storage | IPFS |
| Testing | Foundry, Vitest, Playwright |
| Security and CI | Slither, GitHub Actions |

## Architecture

```mermaid
flowchart TD
    U[Users / Organizers / Validators] --> F[React Web Application]
    F --> W[ethers.js / MetaMask]
    W --> E[EventManager]
    W --> T[TicketNFT]
    W --> M[ResaleMarketplace]
    E -->|Mint / invalidate tickets| T
    T -->|Check event and validator permissions| E
    M -->|Check event rules| E
    M -->|Authorized NFT transfer| T
    M --> L[PricingLibrary]
    F --> I[IPFS]
    T -.->|Metadata URI| I
```

### Smart Contracts

| Contract | Responsibility |
| --- | --- |
| `EventManager.sol` | Event management, primary sales, escrow, refunds and organizer withdrawals |
| `TicketNFT.sol` | ERC-721 minting, ownership, restricted transfers, signature verification and ticket validation |
| `ResaleMarketplace.sol` | Secondary sales, listings, anti-scalping price enforcement and seller withdrawals |
| `PricingLibrary.sol` | Reusable pricing calculations and resale price validation |

## How It Works

1. An organizer creates an event and defines its ticket categories, prices and resale policy.
2. A buyer connects their wallet and purchases a ticket using ETH. The smart contracts mint an NFT and reserve the payment.
3. The buyer can list the ticket on the authorized marketplace. The resale price cannot exceed the contract-defined limit.
4. At the event, the current ticket owner signs a short-lived check-in request. An authorized validator scans the QR code and submits the validation transaction.
5. Once confirmed on-chain, the ticket is marked as used and cannot be validated again.
6. If the event is cancelled, the current eligible ticket holder can claim the original reserved ticket value. Otherwise, the organizer can withdraw the eligible revenue after completion.

The anti-scalping mechanism applies to transfers and payments through the platform; it cannot prevent private off-chain payment arrangements.

## Blockchain Concepts & Security

- ERC-721, mappings, events, modifiers and inter-contract communication
- ETH payments and controlled withdrawals
- Interfaces, inheritance and reusable Solidity libraries
- Escrow Pattern, Withdrawal Pattern and Access Control
- Checks-Effects-Interactions and reentrancy protection
- EIP-712 signatures, nonces and replay protection
- On-chain ownership checks and duplicate refund/check-in prevention
- IPFS content-addressed metadata
- Observer Pattern, gas estimation and transaction lifecycle management

## Planned Repository Structure

```text
ticketchain/
├── blockchain/
│   ├── src/
│   │   ├── EventManager.sol
│   │   ├── TicketNFT.sol
│   │   ├── ResaleMarketplace.sol
│   │   ├── interfaces/
│   │   └── libraries/
│   ├── test/
│   ├── script/
│   └── foundry.toml
├── frontend/
│   ├── src/
│   └── tests/
├── metadata/
├── docs/
├── .github/workflows/
└── README.md
```

## Development Roadmap

- [ ] Define smart contract interfaces and project architecture
- [ ] Implement event management, NFT tickets and escrow
- [ ] Implement the resale marketplace and anti-scalping restrictions
- [ ] Implement QR-based validation and EIP-712 signatures
- [ ] Build the React Web3 application and integrate IPFS
- [ ] Add gas estimation, event listeners and transaction state management
- [ ] Add unit, integration, fuzz and invariant tests
- [ ] Perform security analysis and end-to-end testing
- [ ] Deploy smart contracts to Sepolia and publish deployment documentation

Possible extensions include Merkle Tree presale whitelists, proof-of-attendance NFTs and a Chainlink price feed.

## Getting Started

Planned prerequisites: Foundry, Node.js, npm and a MetaMask wallet. The project will use Anvil for local development and Sepolia for public testnet demonstrations.

Detailed installation instructions, environment configuration and deployed contract addresses will be added once the implementation is available.

## Team

Developed by a team of three students as part of the Blockchain Technologies course. Responsibilities are organized around event management and escrow, NFT security and validation, and marketplace and Web3 integration.

---

Academic project · Ethereum Web3 · Testnet deployment
