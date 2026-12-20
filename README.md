# 🎅 Secret Santa, Sorted

### Give a little joy. Keep the surprise.

Secret Santa, Sorted is a festive gift-exchange web application that makes organising Christmas gift exchanges simple and fun.

Organisers can create a group and share a unique group code. Participants can join, add their wishlists, and privately discover who they are gifting to after the organiser draws the names.

## ✨ Features

- 🎁 Create Secret Santa groups with unique group codes.
- 👥 Join groups using a shared invitation code.
- 📝 Add and update personal wishlists.
- 🎲 Automatically generate Secret Santa assignments.
- 🔒 Privately reveal individual gift matches.
- 🎄 Festive and responsive user interface.
- 🚫 Prevent participants from being assigned to themselves.

## 🛠️ Tech Stack

**Frontend**
- React.js
- Vite
- JavaScript
- HTML5
- CSS3

**Backend**
- Node.js
- AWS Lambda
- AWS SAM

**Database and Infrastructure**
- Amazon DynamoDB data model
- DynamoDB Local for local development
- Docker
- AWS SDK for JavaScript
- AWS SAM CLI

## ☁️ AWS Architecture

The application is designed around an AWS serverless architecture.

- **AWS Lambda:** Handles group creation, participant registration, wishlist updates and Secret Santa assignments.
- **Amazon API Gateway:** Defines HTTP API routes for frontend-backend communication.
- **Amazon DynamoDB:** Provides the database structure for storing groups and participants.
- **AWS SAM:** Defines and builds the serverless backend.

For the current development and demonstration setup, AWS SAM Local runs the Lambda functions locally, while DynamoDB Local runs in Docker. This allows the application to demonstrate the serverless workflow without deploying paid cloud resources.

## 🚀 Getting Started

### Prerequisites

Install the following:

- Node.js 20 or newer
- npm
- Docker Desktop
- AWS SAM CLI
- Git

### 1. Clone the repository

```bash
git clone https://github.com/isharaut1720/Secret-Santa-Sorted.git
cd Secret-Santa-Sorted
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Start DynamoDB Local

Make sure Docker Desktop is running.

```bash
docker run -d --name secret-santa-db -p 8000:8000 amazon/dynamodb-local
```

If the container already exists, start it with:

```bash
docker start secret-santa-db
```

### 5. Create the DynamoDB table

From the backend directory:

```bash
node create-table.mjs
```

### 6. Build the AWS SAM application

```bash
sam build --region ap-south-1
```

### 7. Start the local API

```bash
sam local start-api --region ap-south-1
```

The API will run at:

```text
http://127.0.0.1:3000
```

Keep this terminal running.

### 8. Configure the frontend

In the main project directory, create a `.env` file:

```env
VITE_API_URL=http://127.0.0.1:3000
```

### 9. Start the frontend

Open another terminal in the main project directory:

```bash
npm run dev
```

Open the local URL provided by Vite, usually:

```text
http://localhost:5173
```

## 🎮 How to Use

1. Open the application.
2. Create a Secret Santa group.
3. Copy and share the generated group code.
4. Ask participants to join using the code.
5. Participants can add their wishlists.
6. The organiser draws the Secret Santa names.
7. Each participant privately reveals their assigned match.

## 🔗 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/groups` | Create a group |
| POST | `/groups/{code}/join` | Join a group |
| PATCH | `/groups/{code}/me` | Update wishlist |
| POST | `/groups/{code}/draw` | Draw Secret Santa names |
| GET | `/groups/{code}/me` | Reveal personal match |

## 🔐 Privacy

Participant and organiser access tokens are used to protect individual actions and match results.

Access tokens are stored in the browser. This is a hackathon MVP and does not implement full account authentication or production-grade security.
git commit -m "Update project documentation"
## 🧪 Testing

The application was locally tested for:

- Group creation.
- Participant registration.
- Wishlist submission.
- Secret Santa name drawing.
- Prevention of self-assignment.
- Private match revelation.

## 👩‍💻 Team Members

- Isha Raut
- Akshita
- Debjani

B.Tech Computer Science and Engineering

GitHub: https://github.com/isharaut1720

📄 License

This project is available under the license included in this repository.