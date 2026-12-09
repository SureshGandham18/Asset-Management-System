# Enterprise Asset & Maintenance Management Platform (EAMMP)

A full-stack Enterprise Asset & Maintenance Management Platform built with **Spring Boot 3**, **React**, **MySQL**, and **Redis**, containerized with **Docker Compose**. The application manages hardware lifecycle tracking, employee custody workflows, preventive maintenance automation, event-driven notifications, and role-based work order resolution.

---

## System Architecture

```text
  Browser (http://localhost:5173)
         │
         ▼
  ┌─────────────────────┐        HTTP / REST + JWT        ┌─────────────────────────────┐
  │   React Frontend    │ ──────────────────────────────► │    Spring Boot 3 Backend    │
  │   (Vite + Tailwind  │                                 │  (Spring Security 6 + JPA)  │
  │    served via Nginx)│ ◄────────────────────────────── │   + Async Domain Events     │
  └─────────────────────┘        JSON / ProblemDetail     └──────┬───────────────┬──────┘
                                                                 │               │
                                                        JDBC + Flyway      Spring Cache
                                                                 │               │
                                                                 ▼               ▼
                                                          ┌─────────────┐ ┌─────────────┐
                                                          │  MySQL 8.0  │ │   Redis 7   │
                                                          └─────────────┘ └─────────────┘
```

---

## Key Engineering Features

- **Concurrency-Safe Asset Custody:** Uses JPA optimistic locking (`@Version`) on asset entities to prevent double-checkout race conditions when multiple managers allocate the same hardware concurrently.
- **Role-Based Access Control (RBAC):** Stateless JWT authentication enforced via Spring Security 6 across four distinct roles:
  - `ROLE_ADMIN`: Full system access, department/employee onboarding, user account provisioning, and asset decommissioning.
  - `ROLE_ASSET_MANAGER`: Asset creation, employee checkout/check-in workflows, and technician dispatch.
  - `ROLE_TECHNICIAN`: Views and resolves assigned maintenance work orders.
  - `ROLE_EMPLOYEE`: Views self-assigned hardware (`My Assets`) and reports maintenance issues exclusively on assets currently in their custody.
- **Event-Driven Work Order Notifications (`@Async` & `AFTER_COMMIT`):** Uses Spring application events (`WorkOrderCreatedEvent`, `WorkOrderAssignedEvent`, `WorkOrderStatusChangedEvent`) decoupled via `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` and `@Async` to notify managers on new tickets, technicians on dispatch, and reporting employees on status updates—surfaced in the UI via a polling navbar `NotificationBell`.
- **Automated Preventive Maintenance (`@Scheduled`):** Background scheduler scans for warranty expiration thresholds and generates maintenance tickets routed to the active asset custodian or an inventory manager fallback.
- **Redis JSON Caching & Flyway Migrations:** Versioned SQL schema migrations via Flyway (`V1`–`V7`) and JSON-serialized response caching via Redis (`GenericJacksonJsonRedisSerializer`) for high-read inventory and lookup queries.
- **Complete Asset Audit Trail:** Tracks full custody history (checkout/return timestamps and notes) alongside historical maintenance tickets per asset.
- **Automated Integration Testing:** End-to-end `MockMvc` integration tests backed by **Testcontainers** (`mysql:8.0` and `redis:7-alpine`) validating authentication, checkout state transitions, and duplicate allocation conflicts.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot 3, Spring Security 6 (JWT), Spring Data JPA, Hibernate, Flyway, Spring Async & Scheduling |
| **Frontend** | React, Vite, Tailwind CSS, Axios, React Router |
| **Database & Cache** | MySQL 8.0, Redis 7 |
| **Testing & DevOps** | JUnit 5, MockMvc, Testcontainers, Docker, Docker Compose, Nginx |

---

## Quick Start with Docker Compose

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### 1. Clone and Launch
```bash
git clone [https://github.com/SureshGandham18/Asset-Management-System.git](https://github.com/SureshGandham18/Asset-Management-System.git)
cd Asset-Management-System
docker compose up --build -d
```

Docker Compose will automatically:
1. Start **MySQL 8.0** (mapped to host port `3307`) and **Redis 7** (mapped to host port `6380`).
2. Build and start the **Spring Boot API** on `http://localhost:8080`, apply Flyway migrations, and seed the default administrator account.
3. Build the **React SPA** and serve it via Nginx on `http://localhost:5173`.

### 2. Default Admin Credentials
Open **`http://localhost:5173`** and sign in with the seeded administrator account:
- **Username:** `admin`
- **Password:** `Admin@123`

*(From the **Admin Directory** page, you can create departments, employee profiles, and user accounts for managers, technicians, and employees.)*

### 3. Stop the Application
```bash
docker compose down
```
*(Add `-v` if you want to wipe the MySQL volume and reset the database on the next startup.)*

---

## Running Integration Tests

Ensure Docker Desktop is running, then execute the Testcontainers suite from the project root:

```bash
./mvnw test
```

---

## Project Structure

```text
Asset-Management-System/
├── src/
│   ├── main/
│   │   ├── java/com/enterprise/asset_management/
│   │   │   ├── asset/            # Asset CRUD, search filters, optimistic locking, Redis caching
│   │   │   ├── assignment/       # Checkout, check-in, custody history, my-assets
│   │   │   ├── common/           # GlobalExceptionHandler (RFC 7807), DataInitializer, Cache/Async config
│   │   │   ├── department/       # Department management
│   │   │   ├── employee/         # Employee profiles & technician filtering
│   │   │   ├── maintenance/      # Maintenance tickets, technician dispatch, @Scheduled PM job
│   │   │   ├── notification/     # Domain events, async listeners, notification service & REST API
│   │   │   └── security/         # JWT filter, SecurityConfig, User provisioning
│   │   └── resources/
│   │       └── db/migration/     # Flyway SQL migration scripts (V1 - V7)
│   └── test/                     # Testcontainers end-to-end integration tests
├── asset-management-ui/          # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/                  # Axios client with JWT interceptors & notification API
│   │   ├── components/           # AppLayout, NotificationBell, and workflow modals
│   │   ├── context/              # AuthContext role & session state
│   │   └── pages/                # Assets, My Assets, Work Orders, Admin Directory
│   ├── Dockerfile
│   └── nginx.conf
├── Dockerfile                    # Multi-stage Maven + Temurin JRE build
└── docker-compose.yml            # Full-stack multi-container orchestration
```