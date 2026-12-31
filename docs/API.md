# Bank Management System - API Documentation

## 1. Overview

Base URL: http://localhost:8000

Backend API prefix: /api/v1

The backend uses REST APIs and JSON request/response bodies.

## 2. Authentication

Authentication uses JWT bearer tokens.

After successful login, include the token in protected API requests:

    Authorization: Bearer YOUR_JWT_TOKEN

### Register Customer

- Method: POST
- Endpoint: /api/v1/auth/register
- Access: Public

Example request:

    { "name": "Customer One", "email": "customer@example.com", "password": "Password123" }

Registration creates a CUSTOMER account.

### Login

- Method: POST
- Endpoint: /api/v1/auth/login
- Access: Public

Example request:

    { "email": "customer@example.com", "password": "Password123" }

A successful response contains a JWT token and customer details.

### Setup Password

- Method: POST
- Endpoint: /api/v1/auth/setup-password
- Access: Public route with setup-key protection

Requires the configured password setup key.

## 3. Health Endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /api/health | Public |
| GET | /api/v1/health | Public |
| GET | /actuator/health | Public |

## 4. Account APIs

All account endpoints require JWT authentication unless otherwise specified.

### List Accounts

- Method: GET
- Endpoint: /api/v1/accounts
- Access: Authenticated users

Supported query parameters:

- page: Page number (default 0)
- size: Page size (1 to 100)
- accountNumber: Filter by account number
- customerName: Filter by customer name
- email: Filter by customer email
- minBalance: Minimum balance
- maxBalance: Maximum balance

Example:

    GET /api/v1/accounts?page=0&size=10

### Get Account Details

- Method: GET
- Endpoint: /api/v1/accounts/{number}
- Access: Authenticated users

### Get Account Transactions

- Method: GET
- Endpoint: /api/v1/accounts/{number}/transactions
- Access: Authenticated users

Supports pagination using page and size parameters.

### Open Account

- Method: POST
- Endpoint: /api/v1/accounts
- Access: ADMIN, TELLER

Example request:

    { "customer": { "id": "CUST001", "name": "Customer One", "email": "customer@example.com" }, "accountType": "SAVINGS", "initialDeposit": 1000 }

Supported account types: SAVINGS and CURRENT.

### Update Account

- Method: PATCH
- Endpoint: /api/v1/accounts/{number}
- Access: ADMIN, TELLER

Example request:

    { "overdraftLimit": 5000 }

### Delete Account

- Method: DELETE
- Endpoint: /api/v1/accounts/{number}
- Access: ADMIN
- Successful response: 204 No Content

### Apply Interest

- Method: POST
- Endpoint: /api/v1/accounts/{number}/interest
- Access: ADMIN, TELLER

## 5. Transaction APIs

### Deposit

- Method: POST
- Endpoint: /api/v1/transactions/deposit
- Access: ADMIN, TELLER

Example request:

    { "accountNumber": "ACC1001", "amount": 500 }

### Withdraw

- Method: POST
- Endpoint: /api/v1/transactions/withdraw
- Access: ADMIN, TELLER

Example request:

    { "accountNumber": "ACC1001", "amount": 200 }

### Transfer

- Method: POST
- Endpoint: /api/v1/transactions/transfer
- Access: ADMIN, TELLER, CUSTOMER
- Required header: Idempotency-Key

Example headers:

    Authorization: Bearer YOUR_JWT_TOKEN
    Idempotency-Key: unique-transfer-reference-001

Example request:

    { "fromAccount": "ACC1001", "toAccount": "ACC1002", "amount": 100 }

The idempotency key prevents duplicate processing when an identical request is retried.
Reusing the same key with a different request body returns HTTP 409.

## 6. Report APIs

All report endpoints require ADMIN or TELLER authorization.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/v1/reports/high-value | High-value transactions |
| GET | /api/v1/reports/totals-by-type | Account totals by type |
| GET | /api/v1/reports/deposits-by-type | Deposits grouped by account type |
| GET | /api/v1/reports/top-transactions | Largest transactions |
| GET | /api/v1/reports/top-customers | Top customers |

## 7. Role-Based Access Control

| Operation | ADMIN | TELLER | CUSTOMER |
| --- | --- | --- | --- |
| Read accounts | Yes | Yes | Yes |
| Open accounts | Yes | Yes | No |
| Update accounts | Yes | Yes | No |
| Delete accounts | Yes | No | No |
| Deposit | Yes | Yes | No |
| Withdraw | Yes | Yes | No |
| Transfer | Yes | Yes | Yes |
| View reports | Yes | Yes | No |

## 8. HTTP Status Codes

| Status | Meaning |
| --- | --- |
| 200 | Request successful |
| 201 | Resource created |
| 204 | Successful request with no response body |
| 400 | Invalid request or validation error |
| 401 | Authentication required or invalid token |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Conflict, including reused idempotency key with different request |
| 422 | Business rule violation |
| 500 | Internal server error |

## 9. Validation

- Customer name and email are required during registration.
- Email addresses must have a valid format.
- Password length must be between 8 and 72 characters.
- Transaction amounts must be positive.
- Account numbers are required.
- Pagination page numbers cannot be negative.
- Page size must be between 1 and 100.
- Savings accounts enforce their minimum balance rules.

## 10. Security Notes

- Protected requests require a valid JWT bearer token.
- Registration creates CUSTOMER accounts only.
- ADMIN and TELLER permissions are enforced by Spring Security.
- Password setup requires the configured setup key.
- Never expose JWT secrets, database passwords, or setup keys.
- Do not commit the .env file.

## 11. Docker API Routing

The frontend Nginx container proxies API requests to the backend service.

- Frontend: http://localhost:8000
- API requests: http://localhost:8000/api/
- Health endpoint: http://localhost:8000/actuator/health
