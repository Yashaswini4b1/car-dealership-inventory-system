# 🚗 Car Dealership Inventory System

TDD Kata full-stack implementation using Node.js/Express, SQLite, React, Tailwind CSS and JWT.

## Features
- User registration and login
- JWT-protected APIs
- Vehicle CRUD for admins
- Vehicle search by make/model/category/price
- Purchase decreases stock
- Restock increases stock (admin)
- Purchase disabled when stock is zero
- SQLite persistent database
- Jest + Supertest backend tests
- React SPA with Tailwind CSS
- AI usage documentation
- Git-friendly commit history

## Quick start

### Backend
```bash
cd backend
npm install
npm test
npm start
```
Backend: http://localhost:5000

**Demo Admin Account:**
Use the credentials configured in your local environment.
### Frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite.

## API
- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/vehicles`
- GET `/api/vehicles/search`
- POST `/api/vehicles` (admin)
- PUT `/api/vehicles/:id` (admin)
- DELETE `/api/vehicles/:id` (admin)
- POST `/api/vehicles/:id/purchase`
- POST `/api/vehicles/:id/restock` (admin)

## TDD
Backend tests are in `backend/tests/api.test.js`. The test suite covers health, registration, authentication, vehicle access and out-of-stock purchase behavior.

## My AI Usage
AI tools were used transparently during development for brainstorming API structure, generating initial boilerplate, suggesting test cases, explaining errors, and debugging. All generated code was reviewed, adapted, and tested manually.

## PROMPTS.md
`PROMPTS.md` contains a record of the AI prompts used during development.

## Test report
Run:
```bash
cd backend
npm test
```
Record the passing test output in your final submission.

## Git
Use frequent descriptive commits, for example:
- `test: add registration endpoint tests`
- `feat: implement user registration`
- `test: add vehicle purchase tests`
- `feat: implement vehicle inventory APIs`
- `feat: build inventory dashboard`
- `docs: add setup and AI usage documentation`
