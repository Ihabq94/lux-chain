
# LuxChain

A Proof-of-Work blockchain REST API for luxury product ownership
and digital product passport verification.

Developed by Ihab Qusad as part of the Blockchain Developer
program at Medieinstitutet.

## Project Overview

LuxChain is an educational blockchain application designed to
demonstrate how blockchain technology can support product
traceability and ownership verification in the luxury goods industry.

Each product is identified by a unique serial number. Its registration
and ownership transfers are recorded as transactions and confirmed
through Proof-of-Work mining.

The API allows users to retrieve the current confirmed owner,
inspect the complete ownership history, and verify blockchain integrity.

## Features

- SHA-256 cryptographic hashing
- Proof-of-Work mining
- Configurable mining difficulty
- Deterministic genesis block
- Deterministic JSON serialization
- Immutable mined blocks using deep freezing
- Product registration with unique serial numbers
- Ownership transfer validation
- Prevention of duplicate product registrations
- Prevention of conflicting pending ownership transfers
- Digital product passport verification
- Blockchain integrity validation
- MVC-inspired architecture and separation of concerns
- Centralized error-handling middleware
- Automated unit and integration testing

## Technologies

- Node.js
- JavaScript (ES Modules)
- Express.js
- Node.js Crypto
- dotenv
- Vitest
- Supertest
- V8 Coverage

## Installation

Clone the repository:

```bash
git clone https://github.com/Ihabq94/lux-chain.git
cd lux-chain
```

Install the dependencies:

```bash
npm ci
```

Create a local environment configuration:

```bash
cp .env.example .env
```

Alternatively, create a `.env` file manually with the following
configuration:

```env
PORT=3000
POW_DIFFICULTY=2
```

Start the server:

```bash
npm start
```

The API is available at:

http://localhost:3000

For development with automatic server restarts:

```bash
npm run dev
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| PORT | 3000 | HTTP server port |
| POW_DIFFICULTY | 2 | Number of required leading zeros in mined block hashes |

The supported mining difficulty range is 1–4.

A higher difficulty requires more computational work during mining.

The `.env` file is excluded from version control.
The `.env.example` file provides the required configuration template.

## Project Structure

```text
lux-chain/
├── src/
│   ├── config/
│   │   └── env.js
│   ├── controllers/
│   │   └── blockchain.controller.js
│   ├── engine/
│   │   ├── block.js
│   │   └── blockchain.js
│   ├── errors/
│   │   └── AppError.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── validateTransaction.js
│   ├── routes/
│   │   └── blockchain.routes.js
│   ├── services/
│   │   └── ownership.service.js
│   ├── utils/
│   │   ├── deepFreeze.js
│   │   └── serialize.js
│   ├── app.js
│   └── server.js
├── tests/
│   ├── integration/
│   │   └── blockchain.api.test.js
│   └── unit/
│       ├── block.test.js
│       ├── blockchain.test.js
│       ├── env.test.js
│       ├── errorHandler.test.js
│       ├── ownership.test.js
│       ├── serialize.test.js
│       └── server.test.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Architecture

The project uses an MVC-inspired architecture with a separate
service layer and blockchain engine.

```mermaid
flowchart TD
    A[HTTP Client] --> B[Express Routes]
    B --> C[Validation Middleware]
    C --> D[Controllers]
    B --> D
    D --> E[Ownership Service]
    D --> F[Blockchain Engine]
    E --> F
    F --> G[Block]
    G --> H[Deterministic Serialization]
    G --> I[SHA-256 Hashing]
    C --> J[Central Error Handler]
    D --> J
```

### Responsibilities

| Layer | Responsibility |
|---|---|
| Routes | Define API endpoints |
| Controllers | Handle requests and responses |
| Services | Manage product ownership and business rules |
| Engine | Manage blocks, transactions, mining and chain integrity |
| Middleware | Validate input and handle HTTP errors |
| Utilities | Deterministic serialization and deep freezing |
| Configuration | Manage environment settings |

## Blockchain Design

### Block Structure

Each block contains:

| Property | Description |
|---|---|
| index | Position in the blockchain |
| timestamp | Block creation timestamp |
| data | Array of confirmed transactions |
| previousHash | Hash of the preceding block |
| nonce | Value incremented during mining |
| hash | SHA-256 hash of the block |

### Genesis Block

The blockchain starts with a deterministic genesis block
containing fixed initial values.

This ensures that blockchain instances start from the same
initial block.

### Proof-of-Work

Mining increments the nonce and recalculates the block hash
until the hash starts with the required number of zeros.

For example, with a difficulty of 2:

```text
006b307afb560d863aaa5bed798bd75d16...
```

The genesis block is treated separately from mined blocks.

### Deterministic Serialization

Object keys are serialized in a consistent order before hashing.

This prevents differences in object property insertion order
from producing different hashes for equivalent transaction data.

### Immutability

Mined blocks and their nested data are deep-frozen to prevent
accidental modification.

Blockchain integrity is also checked by validating block indexes,
hashes, previous hash references and Proof-of-Work requirements.

## Transaction Structure

```json
{
  "serialNumber": "ROLEX-2026-001",
  "fromAddress": "Manufacturer",
  "toAddress": "AuthorizedDealer",
  "timestamp": 1796788800001
}
```

| Field | Description |
|---|---|
| serialNumber | Unique product identifier |
| fromAddress | Previous owner, or null for registration |
| toAddress | New owner |
| timestamp | Positive safe integer representing a timestamp |

## Ownership Validation

LuxChain applies ownership rules before accepting transactions
into the pending transaction pool.

- A new product must not already exist.
- Product registration requires `fromAddress` to be null.
- A transferred product must already exist in confirmed or pending state.
- The sender must match the projected current owner.
- Ownership cannot be transferred to the same owner.
- Conflicting pending transfers are rejected.
- Invalid transactions are rejected before mining.

The system distinguishes between confirmed ownership and
projected ownership.

Confirmed ownership is derived from mined blocks.
Projected ownership also considers accepted pending transactions.

The verification endpoint returns confirmed ownership only.

## REST API

Base URL:

```text
http://localhost:3000/api
```

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/chain | Retrieve the complete blockchain |
| POST | /api/transactions | Register a product or transfer ownership |
| POST | /api/mine | Mine pending transactions |
| GET | /api/verify/:id | Verify a product passport |

## Usage Example

The following example demonstrates the complete ownership
lifecycle of a luxury product.

### 1. Register a Product

```bash
curl -i -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "serialNumber": "ROLEX-2026-001",
    "fromAddress": null,
    "toAddress": "Manufacturer",
    "timestamp": 1796788800000
  }'
```

Expected response: `201 Created`.

The transaction is added to the pending transaction pool.

### 2. Mine the Registration

```bash
curl -i -X POST http://localhost:3000/api/mine
```

Expected response: `201 Created`.

The registration becomes part of the confirmed blockchain.

### 3. Transfer Ownership to a Dealer

```bash
curl -i -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "serialNumber": "ROLEX-2026-001",
    "fromAddress": "Manufacturer",
    "toAddress": "AuthorizedDealer",
    "timestamp": 1796788800001
  }'
```

Expected response: `201 Created`.

Mine the transfer:

```bash
curl -i -X POST http://localhost:3000/api/mine
```

### 4. Transfer Ownership to a Customer

```bash
curl -i -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{
    "serialNumber": "ROLEX-2026-001",
    "fromAddress": "AuthorizedDealer",
    "toAddress": "Ihab",
    "timestamp": 1796788800002
  }'
```

Mine the final transfer:

```bash
curl -i -X POST http://localhost:3000/api/mine
```

### 5. Verify the Product Passport

```bash
curl -i http://localhost:3000/api/verify/ROLEX-2026-001
```

Expected response: `200 OK`.

The response contains:

- Product serial number
- Current confirmed owner
- Complete confirmed ownership history
- Block index for each transaction
- Block hash for each transaction
- Blockchain integrity status (`chainValid`)

After completing the example, the confirmed owner is `Ihab`,
the ownership history contains three transactions, and
`chainValid` is `true`.

### 6. Retrieve the Complete Blockchain

```bash
curl -i http://localhost:3000/api/chain
```

Expected response: `200 OK`.

After completing the example on a fresh server, the blockchain
contains the genesis block and three mined blocks.

The transaction timestamps in this example are fixed demonstration
values. Block hashes and nonces will vary between mining sessions.

## Error Handling

The API uses centralized error-handling middleware and returns
consistent JSON error responses.

| HTTP Status | Description |
|---|---|
| 200 | Successful retrieval |
| 201 | Transaction accepted or block mined |
| 400 | Invalid input or malformed JSON |
| 404 | Product or route not found |
| 422 | Business rule or integrity validation failure |
| 500 | Unexpected internal server error |

### Invalid Transaction Example

Attempting to transfer a product from a previous owner
returns HTTP 422:

```json
{
  "error": "Sender is not the current owner."
}
```

Other examples:

```json
{
  "error": "Product already exists."
}
```

```json
{
  "error": "Product not found."
}
```

```json
{
  "error": "No pending transactions to mine."
}
```

Unexpected internal errors return a generic message to avoid
exposing implementation details or stack traces.

```json
{
  "error": "Internal server error."
}
```

## Testing

The project was developed using Test-Driven Development (TDD)
with RED and GREEN commits for core functionality, followed by
additional regression and coverage tests.

Run all automated tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate the coverage report:

```bash
npm run test:coverage
```

### Automated Test Results

| Test suite | Passing tests |
|---|---:|
| Block | 8 |
| Blockchain | 28 |
| Environment configuration | 4 |
| Error handler | 6 |
| Ownership service | 29 |
| Serialization | 3 |
| Server startup | 7 |
| REST API integration | 56 |
| **Total** | **141** |

### Code Coverage

| Metric | Coverage |
|---|---:|
| Statements | 100% |
| Branches | 100% |
| Functions | 100% |
| Lines | 100% |

Coverage includes all JavaScript source files under `src/`.

### Manual Testing

The running API was also tested using curl.

Verified scenarios include:

- Successful server startup
- Product registration
- Proof-of-Work mining
- Ownership transfers
- Complete product passport verification
- Rejection of transfers from previous owners
- Rejection of duplicate registrations
- Rejection of invalid input
- Verification of unknown products
- Rejection of mining without pending transactions
- Final blockchain inspection

All 15 planned manual checks passed.

## Development Approach

The Git history documents the incremental development process.

Core development followed the TDD approach:

1. RED — Write tests for new functionality.
2. GREEN — Implement functionality until the tests pass.
3. Review and improve the implementation where necessary.

Additional tests were introduced to improve coverage and verify
edge cases without removing source files from the coverage report.

## Limitations and Future Improvements

LuxChain is an educational prototype and is not intended for
production use.

Current limitations include:

- Blockchain data is stored in memory and resets when the server restarts.
- The application runs as a single-node blockchain.
- Owner identifiers are strings rather than cryptographically verified addresses.
- Transactions do not use digital signatures.
- The API does not include authentication or authorization.
- Transaction timestamps are validated as positive safe integers,
  but are not checked against the current time.
- Digital records alone cannot guarantee the authenticity of physical products.
- Proof-of-Work mining is synchronous and may block the event loop.

Potential future improvements include:

- Persistent blockchain storage
- Public-key cryptography and digital signatures
- Manufacturer authentication
- QR code or NFC-based product identification
- Distributed blockchain networking and consensus
- Asynchronous mining
- A web interface for product passport verification

## Author

**Ihab Qusad**

Blockchain Developer — Medieinstitutet

GitHub: https://github.com/Ihabq94
