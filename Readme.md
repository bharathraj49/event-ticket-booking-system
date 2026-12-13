# Event Ticket Booking System

A full-stack Event Ticket Booking System built using the MERN stack. Users can browse upcoming events, book tickets, view their bookings, and cancel bookings. Administrators can manage events and available seats.

## Features

### User Authentication
- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control for USER and ADMIN.

### Event Management
- Admins can create, update, and delete events.
- Users can view upcoming events.
- Search and filter events by name, venue, category, date range, and ticket price.
- Unique event codes for every event.

### Ticket Booking
- Users can book tickets for upcoming events.
- Validates ticket quantity and available seats.
- Prevents booking for past events.
- Automatically updates available seats after booking.
- Stores ticket price and total amount at booking time.

### Booking Management
- Users can view their booking history.
- Users can cancel their own bookings before the event starts.
- Prevents duplicate cancellations.
- Restores available seats after successful cancellation.
- Prevents users from cancelling another user's booking.

### Admin Features
- Create, update, and delete events.
- Add seats to existing events.
- Restricts event management operations to administrators.

## Tech Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcryptjs

**Testing**
- Jest
- Supertest
- MongoDB Memory Server (Replica Set)

## Project Structure

```text
event-ticket-booking-system/
│
├── Backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── app.js
│   ├── server.js
│   ├── jest.config.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
│
├── prompts/
├── screenshots/
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or a MongoDB instance
- Git

### 1. Clone the repository

```bash
git clone https://github.com/bharatraj49/event-ticket-booking-system.git

cd event-ticket-booking-system
```

### 2. Backend setup

```bash
cd Backend
npm install
```

Create a `.env` file inside the `Backend` directory:

```env
PORT=5550
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
```

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5550`

### 3. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will display the frontend development URL, usually:

`http://localhost:5173`

## API Endpoints

Base URL: `http://localhost:5550/api`

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Login |

### Events

| Method | Endpoint | Description |
|---|---|---|
| GET | `/events` | Get upcoming events |
| POST | `/events` | Create event (ADMIN) |
| PUT | `/events/:id` | Update event (ADMIN) |
| DELETE | `/events/:id` | Delete event (ADMIN) |
| POST | `/events/:id/book` | Book tickets |
| POST | `/events/:id/add-seats` | Add seats (ADMIN) |

### Bookings

| Method | Endpoint | Description |
|---|---|---|
| GET | `/bookings/me` | View user's bookings |
| POST | `/bookings/:id/cancel` | Cancel a booking |

Protected endpoints require a JWT access token in the request header:

```text
Authorization: Bearer <your_token>
```

## Automated Testing

The backend uses Jest and Supertest for automated API testing. MongoDB Memory Server runs an isolated replica set to support transaction-based booking and cancellation tests.

Run all backend tests:

```bash
cd Backend
npm test
```

Run a specific test file:

```bash
npm test -- --runTestsByPath tests/booking.test.js
```

### Test Results

Latest test execution:

| Test Suite | Tests Passed |
|---|---:|
| app.test.js | 1 |
| auth.test.js | 7 |
| event.test.js | 14 |
| booking.test.js | 14 |
| **Total** | **36** |

**Result: 4 test suites passed, 36 tests passed.**

## Security

- Passwords are hashed before storage.
- JWT authentication protects private routes.
- Role-based middleware restricts administrator operations.
- Users can only access and cancel their own bookings.
- Environment variables are used for database credentials and JWT secrets.

## My AI Usage

AI tools were used as development assistance during this project for:

- Understanding and planning application architecture.
- Generating and improving boilerplate code.
- Debugging implementation issues.
- Developing automated tests using Jest and Supertest.
- Reviewing API validation and business logic.
- Improving project documentation.

AI assistance was reviewed and tested during development. AI-assisted commits include the required co-author attribution.

The complete, unedited AI conversation history is maintained in the `prompts/` directory as required by the assessment.

## Future Improvements

- Online payment integration.
- Email booking confirmations.
- Event image uploads.
- Deployment with production environment configuration.
