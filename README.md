# Virtual-Sathi — empathetic AI companion

Virtual-Sathi is a React + Vite frontend for your Spring Boot mini-project. It uses Keycloak for sign-in and registration, and sends chat messages to the stateless public chat endpoint.

## 1. Configure Keycloak

The frontend defaults to the Keycloak server and identifiers used in your earlier Mini-Project setup:

```dotenv
VITE_KEYCLOAK_URL=http://localhost:8181
VITE_KEYCLOAK_REALM=Mini-Project
VITE_KEYCLOAK_CLIENT_ID=Back-end
```

Copy the environment file before running:

```bash
cp .env.example .env
```

In the Keycloak admin console, verify that the realm name and client ID match the values above. The browser app must use a **Public** client (Client authentication OFF) with:

- Standard Flow enabled.
- PKCE method `S256`.
- Valid Redirect URIs: `http://localhost:5173/*`.
- Web Origins: `http://localhost:5173`.
- Registration enabled in the realm if users should be able to create accounts.

The client ID is not a secret. Do not put a Keycloak client secret in a `VITE_*` variable. If `Back-end` is a confidential client in your Keycloak realm, create a dedicated public client such as `virtual-sathi-frontend` and set `VITE_KEYCLOAK_CLIENT_ID` to that new ID.

Sign-in and account creation redirect to Keycloak's hosted pages at `http://localhost:8181`; Keycloak handles credentials and any configured identity providers. No password is collected or stored by this React frontend.

## 2. Run the backend

The frontend expects the Spring Boot backend at `http://localhost:8080` by default. Change `VITE_PROXY_TARGET` in `.env` if your backend uses another host or port.

The backend must expose and permit:

```text
POST /api/public/chat
```

Request:

```json
{ "message": "I've been feeling overwhelmed lately" }
```

Response:

```json
{ "reply": "..." }
```

The public chat route remains stateless and does not require a bearer token. Keycloak currently protects the frontend entry experience; other protected Spring endpoints will need their own Keycloak JWT validation configuration before they can accept Keycloak access tokens.

## 3. Run the frontend

Requirements: Node.js 20.19+ (or 22.12+) and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

Vite proxies `/api` to the Spring Boot backend. Keycloak authentication goes directly to `http://localhost:8181` using Authorization Code Flow with PKCE (`S256`).

## 4. Scroll behavior

On desktop, the conversation transcript and sidebar scroll independently while the composer stays available. On mobile, the document uses natural page scrolling so long welcome content, messages and the composer remain reachable without nested-scroll traps.

## 5. Privacy and safety

Chat content is sent to the AI provider configured by the backend. The frontend keeps the visible transcript in memory only and does not send previous messages as context because the current `respondOnce()` API accepts one message at a time. Virtual-Sathi is a supportive AI companion, not a substitute for professional mental-health or emergency care.
