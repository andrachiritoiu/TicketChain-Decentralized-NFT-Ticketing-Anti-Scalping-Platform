# Ticket metadata

These files describe how a ticket looks in wallets and in the TicketChain app. All data is fictional.

| File | Purpose |
| --- | --- |
| `event.svg` | Test image for the event |
| `ticket-general.json` | ERC-721 metadata: name, description, image and attributes |

All tickets in the same category use the same JSON file.

## Upload with Pinata

Upload the image first, because the JSON file needs its CID.

1. Sign in at [pinata.cloud](https://pinata.cloud)
2. Upload `event.svg` as a **public** file and copy its CID
3. In `ticket-general.json`, replace `IMAGE_CID` with the copied CID and keep `ipfs://`
4. Upload `ticket-general.json` as a **public** file and copy its CID
5. Use `ipfs://JSON_CID` as the ticket URI, where `JSON_CID` is the CID from step 4

If a file changes, its CID changes too, so it must be uploaded again. Tickets that are already minted keep the old URI.

Never commit the Pinata API key or JWT.

## Metadata is public

Anyone can read these files, and copies can remain on IPFS even after you remove them from Pinata.

Never put in the image or in the JSON file:

- personal data, such as names, emails, phone numbers or wallet addresses of buyers
- signatures or check-in requests
- QR codes

The check-in QR code is created in the app, for a short time, and is never uploaded to IPFS.
