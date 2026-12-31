# Bank Management System

A full-stack banking application built using Java, Spring Boot, Spring Data JPA, MySQL, JavaScript, and Docker.

## Technology Stack

- Java 17
- Spring Boot 3.3.5
- Spring Data JPA and Hibernate
- Spring Security and JWT
- MySQL 8
- Maven
- HTML, CSS, JavaScript
- Nginx
- Docker and Docker Compose

## Features

- Customer registration and login
- JWT authentication
- ADMIN, TELLER, and CUSTOMER roles
- Savings and current accounts
- Account management
- Deposits, withdrawals, and transfers
- Transaction history and pagination
- Idempotent transfers
- Reports
- Input validation and error handling
- Docker-based deployment

## Project Structure

- src/main - Backend source code
- src/test - Automated tests
- sql/init - Database initialization scripts
- scripts - Smoke test scripts
- web - Nginx frontend configuration
- Dockerfile - Backend image
- docker-compose.yml - Deployment configuration

## Prerequisites

- Java 17
- Maven
- Docker Desktop with WSL 2
- Git

## Docker Deployment

### 1. Configure environment variables

Copy .env.example to .env and replace all placeholder values with strong secrets.

Never commit .env to Git.

### 2. Build and start the application

    docker compose up -d --build

### 3. Check container status

    docker compose ps

### 4. Access the application

- Frontend: http://localhost:8000
- API Health: http://localhost:8000/actuator/health

### 5. View application logs

    docker compose logs -f

## Database

MySQL runs inside Docker using a persistent named volume.

Database initialization scripts are located in sql/init/.

Initialization scripts execute automatically when the database volume is first created.

Important: Do not use docker compose down -v unless you intentionally want to delete the database volume and its data.

## Automated Testing

Run the automated test suite:

    mvn clean test

Test coverage:
- 10 unit tests
- 16 integration tests

Total: 26 automated tests.

## End-to-End Smoke Testing

Run the smoke test from WSL:

    bash scripts/smoke-test.sh

The script checks authentication, authorization, account operations, transactions, idempotency and frontend availability.

Total: 24 smoke-test assertions.

## API Documentation

See docs/API.md for detailed endpoint documentation.

## Security

- Passwords are securely hashed.
- JWT authentication protects private API endpoints.
- Role-based authorization restricts sensitive operations.
- Secrets are provided through environment variables.
- The .env file is excluded from Git.
- The API Docker container runs as a non-root user.

## Testing Status

| Test Category | Result |
| --- | ---: |
| Unit tests | 10/10 passed |
| Integration tests | 16/16 passed |
| Smoke tests | 24/24 passed |

## License

This project is developed for educational and demonstration purposes.
