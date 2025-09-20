# Simple Auction Platform

A complete web application that enables users to create auction listings and bid on items, built with ReactJS frontend, Golang backend API, and PostgreSQL database.

## Features

- **User Authentication**: Secure registration and login with JWT tokens
- **Auction Management**: Create and browse auction items with time-based endings
- **Real-time Bidding**: Place bids with validation and history tracking
- **Security Hardening**: Rate limiting, input sanitization, and comprehensive logging
- **Responsive Design**: Mobile-friendly interface built with Tailwind CSS

## Prerequisites

- Go 1.21 or higher
- PostgreSQL 12 or higher
- Node.js 16 or higher

## Database Setup

1. Install PostgreSQL and create a database:
```sql
CREATE DATABASE auction_platform;
```

2. Copy the environment configuration:
```bash
cp .env.example .env
```

3. Update the `.env` file with your database credentials.

## Backend Setup

1. Install Go dependencies:
```bash
go mod tidy
```

2. Run the server:
```bash
go run cmd/server/main.go
```

The server will start on port 8080 (or the port specified in the PORT environment variable).

## Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install Node.js dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The frontend will be available at `http://localhost:3000`.

## Database Migrations

Database migrations are automatically run when the server starts. The migrations will create the following tables:
- `users` - User accounts with authentication
- `items` - Auction items/listings
- `bids` - Bids placed on auction items
- `schema_migrations` - Migration tracking

## Project Structure

```
├── cmd/
│   └── server/          # Application entry point
├── internal/
│   ├── database/        # Database connection and migrations
│   ├── handlers/        # HTTP request handlers
│   ├── middleware/      # HTTP middleware (auth, security, rate limiting)
│   ├── models/          # Data models
│   ├── repository/      # Data access layer
│   └── services/        # Business logic services
├── frontend/
│   ├── public/          # Static assets
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── contexts/    # React contexts (auth, toast, loading)
│   │   ├── hooks/       # Custom React hooks
│   │   ├── pages/       # Page components
│   │   ├── services/    # API service functions
│   │   └── utils/       # Utility functions
│   ├── package.json     # Frontend dependencies
│   └── tailwind.config.js # Tailwind CSS configuration
├── .env.example         # Environment variables template
├── go.mod              # Go module definition
├── SECURITY.md         # Security implementation details
├── MANUAL_TESTING_GUIDE.md # Testing instructions
└── README.md           # This file
```

## API Endpoints

### Authentication
- `POST /api/users/register` - User registration
- `POST /api/users/login` - User authentication

### Items
- `GET /api/items` - List all active auction items
- `GET /api/items/{itemId}` - Get specific item details
- `POST /api/items` - Create new auction item (authenticated)

### Bidding
- `POST /api/items/{itemId}/bid` - Place bid on item (authenticated)
- `GET /api/items/{itemId}/bids` - Get bidding history for item

### System
- `GET /health` - Health check endpoint
- `GET /metrics` - Application metrics

## Development Status

✅ **Complete** - All features implemented and tested

### Backend Features
- ✅ Project structure and database foundation
- ✅ Core data models and validation
- ✅ Authentication system with JWT
- ✅ Authentication middleware
- ✅ User repository layer
- ✅ Item management system
- ✅ Bidding system with validation
- ✅ REST API handlers
- ✅ HTTP server and routing
- ✅ Security hardening (rate limiting, input sanitization)

### Frontend Features
- ✅ React application structure
- ✅ Authentication components (login/register)
- ✅ Item listing and detail views
- ✅ Item creation functionality
- ✅ Bidding interface with history
- ✅ Navigation and responsive layout
- ✅ Error handling and user feedback
- ✅ Tailwind CSS styling

## Getting Started

1. **Clone the repository**
2. **Set up the database** (see Database Setup section)
3. **Configure environment** (copy .env.example to .env)
4. **Start the backend** (see Backend Setup section)
5. **Start the frontend** (see Frontend Setup section)
6. **Open your browser** to `http://localhost:3000`

For detailed testing instructions, see [MANUAL_TESTING_GUIDE.md](MANUAL_TESTING_GUIDE.md).

For security implementation details, see [SECURITY.md](SECURITY.md).