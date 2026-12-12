🩸 Sweety – Blood Glucose Tracker

A full-stack web application built with Node.js, Express, PostgreSQL, and React that enables diabetes patients to log up to 4 blood glucose readings per day and track Daily, Month-to-Date, and Monthly health trends.

✨ Features Implemented


Core Features

• User Authentication & Isolation: Secure registration and login using bcryptjs password hashing and JWT authentication. Users can only access, modify, or delete their own readings.
• Readings Management (CRUD): Add, view, edit, and delete blood glucose readings (mg/dl) across four daily slots:
	• Morning (fasting)
	• After breakfast
	• After lunch
	• After dinner
• Strict Client & Server Validation:
	• Required glucose value check ("Please enter a glucose value.")
	• Whole-number range enforcement between 40 and 600 mg/dl ("Value must be between 40 and 600 mg/dl.")
	• One reading per slot per day ("You already have an <Slot> reading for this date.")
	• Maximum 4 readings per day ("You can add only 4 readings per day.")
	• No future dates allowed ("Date cannot be in the future.")
• Dynamic Reports: Calculates Highest, Lowest, Average (rounded to 1 decimal), and Reading Count with friendly empty states for:
	• Daily Report (including the list of readings by slot)
	• Month-to-Date Report (1st of selected month through selected date)
	• Monthly Report (1st through last day of the previous calendar month)

Bonus Features Included

• Interactive Trend Chart: Month-to-date glucose trend line chart built with Recharts visualizing daily average, highest, and lowest values.
• Docker Support: docker-compose.yml to spin up PostgreSQL (with automatic schema initialization) and the Express API container.
• Automated API & Validation Tests: Integration test suite using Jest and Supertest.

🛠 Tech Stack

• Frontend: React (Vite), Axios, Recharts
• Backend: Node.js, Express, pg (node-postgres), bcryptjs, jsonwebtoken
• Database: PostgreSQL 16
• Testing & DevOps: Jest, Supertest, Docker & Docker Compose

🚀 Getting Started


Prerequisites

• Node.js (v18+)
• PostgreSQL (v14+) or Docker Desktop

1. Clone the Repository

bash
git clone <your-public-github-repo-url>
cd sweety-glucose-tracker
Use code with caution.

2. Database Setup (PostgreSQL)

Create a PostgreSQL database named sweety_db and run the schema script:
bash
createdb -U postgres sweety_db
psql -U postgres -d sweety_db -f server/src/db/schema.sql
Use code with caution.
(Alternatively, you can run the contents of server/src/db/schema.sql using pgAdmin's Query Tool.)

3. Backend Setup & Seed Data

bash
cd server
npm install
cp .env.example .env
Use code with caution.
Update server/.env with your PostgreSQL credentials and JWT secret:
env
PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/sweety_db
JWT_SECRET=your_super_secret_jwt_key_here
Use code with caution.
Seed the database with a demo account and sample readings:
bash
npm run seed
Use code with caution.
• Demo Credentials: demo@sweety.app / demo123
Start the backend server:
bash
npm run dev
Use code with caution.
The API will run at http://localhost:5000.

4. Frontend Setup

Open a new terminal in the project root:
bash
cd client
npm install
cp .env.example .env
npm run dev
Use code with caution.
Open http://localhost:5173 in your browser and click Use Demo Account to log in immediately.

🐳 Running with Docker (Optional)

To start PostgreSQL and the Express API via Docker Compose from the root folder:
bash
docker-compose up --build
Use code with caution.
Once running, seed the containerized database and start the React client:
bash
docker exec -it sweety_api npm run seed
cd client && npm install && npm run dev
Use code with caution.

🧪 Running Tests

The backend includes a Jest + Supertest suite verifying user authentication, data isolation, all 5 validation rules, edit conflict handling, and report calculations.
bash
cd server
npm test
Use code with caution.

📝 Notes & Assumptions


Key Assumptions

1. Timezone Handling (Asia/Kolkata): Because blood glucose logs are tied to calendar days rather than exact timestamps, dates are stored as PostgreSQL DATE (YYYY-MM-DD) values and returned as raw strings to prevent UTC/IST midnight date shifts. Future-date validation compares against the current date in Asia/Kolkata (IST).
2. Whole Number Readings: Standard glucometers in India report blood sugar in whole mg/dl units; decimal inputs are rejected to strictly enforce the whole-number rule.
3. Edit Conflict Checks: When editing an existing reading's value on the same date and slot, the API excludes that reading's ID from the duplicate-slot check so users can update values seamlessly.

What I Would Improve With More Time

• Pagination & History Table: Add GET /api/readings?page=1&limit=20 with a searchable full-history view alongside the daily dashboard.
• Frontend Component Tests: Add React Testing Library tests for ReadingForm validation states and report rendering.
• Doctor / Caregiver View: Add role-based access (patient vs. doctor) allowing assigned doctors to view read-only patient trends and flag out-of-range spikes.
• Redis Caching & Reminders: Cache monthly report aggregates in Redis (invalidated on reading create/update/delete) and add a scheduled reminder job for users who log fewer than 4 readings in a day.
