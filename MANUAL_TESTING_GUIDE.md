# Manual Testing Guide - Simple Auction Platform

## Prerequisites

Before starting, ensure you have:

- Go 1.21 or higher installed
- Node.js 16 or higher installed
- PostgreSQL 12 or higher installed and running
- Database `auction_platform` created

## Quick Setup

### 1. Database Setup (if not already done)

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE auction_platform;

# Exit PostgreSQL
\q
```

### 2. Environment Configuration

```bash
# Copy environment template (if not already done)
cp .env.example .env

# Edit .env file with your database credentials
# Example .env content:
# DB_HOST=localhost
# DB_PORT=5432
# DB_USER=postgres
# DB_PASSWORD=your_password
# DB_NAME=auction_platform
# JWT_SECRET=your-secret-key-change-in-production
# PORT=8080
```

## Starting the Servers

### Terminal 1: Backend Server

```bash
# Navigate to project root
cd /path/to/AuctionPlatform

# Install Go dependencies
go mod tidy

# Start the backend server
go run cmd/server/main.go
```

**Expected Output:**

```
Server starting on port 8080
Health check available at: http://localhost:8080/health
Metrics available at: http://localhost:8080/metrics
```

**Backend will be available at:** `http://localhost:8080`

### Terminal 2: Frontend Server

```bash
# Navigate to frontend directory
cd /path/to/AuctionPlatform/frontend

# Install Node.js dependencies (first time only)
npm install

# Start the frontend development server
npm start
```

**Expected Output:**

```
Compiled successfully!

You can now view frontend in the browser.

  Local:            http://localhost:3000
  On Your Network:  http://192.168.x.x:3000
```

**Frontend will be available at:** `http://localhost:3000`

## Manual Testing Scenarios

### 1. Basic Health Checks

#### Backend Health Check

```bash
# Test backend health endpoint
curl http://localhost:8080/health
```

**Expected Response:**

```json
{ "status": "healthy", "service": "simple-auction-platform" }
```

#### Frontend Access

- Open browser to `http://localhost:3000`
- Should see the auction platform homepage

### 2. Security Features Testing

#### Rate Limiting Test

```bash
# Test authentication rate limiting (should block after 5 requests)
for i in {1..7}; do
  echo "Request $i:"
  curl -X POST http://localhost:8080/api/users/login \
    -H "Content-Type: application/json" \
    -H "User-Agent: TestClient/1.0" \
    -d '{"email":"test@example.com","password":"wrongpassword"}' \
    -w "\nStatus: %{http_code}\n\n"
done
```

**Expected:** First 5 requests return 401, requests 6-7 return 429 (Too Many Requests)

#### Security Headers Test

```bash
# Test security headers
curl -I http://localhost:8080/health
```

**Expected Headers:**

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'
Referrer-Policy: strict-origin-when-cross-origin
```

#### Suspicious User Agent Test

```bash
# Test suspicious user agent blocking
curl http://localhost:8080/health -H "User-Agent: sqlmap/1.0"
```

**Expected:** 400 Bad Request with security error

### 3. User Registration and Authentication

#### Register New User

```bash
curl -X POST http://localhost:8080/api/users/register \
  -H "Content-Type: application/json" \
  -H "User-Agent: TestClient/1.0" \
  -d '{
    "name": "Test User",
    "email": "testuser@example.com",
    "password": "securepassword123"
  }'
```

**Expected:** 201 Created with user data and JWT token

#### Login User

```bash
curl -X POST http://localhost:8080/api/users/login \
  -H "Content-Type: application/json" \
  -H "User-Agent: TestClient/1.0" \
  -d '{
    "email": "testuser@example.com",
    "password": "securepassword123"
  }'
```

**Expected:** 200 OK with user data and JWT token

### 4. Frontend User Interface Testing

#### Registration Flow

1. Navigate to `http://localhost:3000/register`
2. Fill in registration form:
   - Name: "Test User"
   - Email: "testuser@example.com"
   - Password: "securepassword123"
3. Submit form
4. Should redirect to items page with success message

#### Login Flow

1. Navigate to `http://localhost:3000/login`
2. Fill in login form:
   - Email: "testuser@example.com"
   - Password: "securepassword123"
3. Submit form
4. Should redirect to items page and show user as logged in

#### Item Creation (Authenticated)

1. Ensure you're logged in
2. Navigate to `http://localhost:3000/create-item`
3. Fill in item form:
   - Name: "Test Auction Item"
   - Description: "This is a test item for auction"
   - Starting Price: "10.00"
   - Auction End Time: (select future date/time)
4. Submit form
5. Should redirect to items list with new item visible

#### Bidding Flow

1. Navigate to items list
2. Click on an item to view details
3. Enter bid amount (higher than current price)
4. Submit bid
5. Should see bid confirmation and updated price

### 5. Security Logging Verification

Check the server terminal for security logs. You should see entries like:

```
[SECURITY] EVENT=USER_REGISTERED IP=127.0.0.1 USER_ID=1 USER_AGENT=TestClient/1.0 MESSAGE=email=testuser@example.com
[SECURITY] EVENT=AUTH_SUCCESS IP=127.0.0.1 USER_ID=1 USER_AGENT=TestClient/1.0 MESSAGE=email=testuser@example.com success=true
[SECURITY] EVENT=RATE_LIMIT_EXCEEDED IP=127.0.0.1 USER_ID=0 USER_AGENT=TestClient/1.0 MESSAGE=endpoint=/api/users/login
```

### 6. Error Handling Testing

#### Invalid JSON

```bash
curl -X POST http://localhost:8080/api/users/register \
  -H "Content-Type: application/json" \
  -H "User-Agent: TestClient/1.0" \
  -d '{"invalid": json}'
```

**Expected:** 400 Bad Request with error message

#### Missing User Agent

```bash
curl -X POST http://localhost:8080/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","password":"password"}'
```

**Expected:** 400 Bad Request (blocked by security middleware)

#### Large Request Body

```bash
# Create a large payload (>1MB)
python3 -c "print('{\"data\":\"' + 'a'*1048577 + '\"}'))" | \
curl -X POST http://localhost:8080/api/users/register \
  -H "Content-Type: application/json" \
  -H "User-Agent: TestClient/1.0" \
  -d @-
```

**Expected:** 413 Request Entity Too Large

## Troubleshooting

### Backend Issues

#### Database Connection Error

```
Error: failed to connect to database
```

**Solution:** Check PostgreSQL is running and credentials in `.env` are correct

#### Port Already in Use

```
Error: listen tcp :8080: bind: address already in use
```

**Solution:** Change PORT in `.env` or kill process using port 8080

### Frontend Issues

#### Module Not Found

```
Error: Cannot resolve module 'react'
```

**Solution:** Run `npm install` in frontend directory

#### CORS Errors

```
Access to fetch at 'http://localhost:8080' from origin 'http://localhost:3000' has been blocked by CORS policy
```

**Solution:** Backend CORS middleware should handle this automatically. Check backend is running.

### Security Testing Issues

#### Rate Limiting Not Working

- Ensure requests are coming from same IP
- Check rate limiter configuration in `cmd/server/main.go`
- Verify middleware order

#### Security Headers Missing

- Check security middleware is properly configured
- Verify middleware order in server setup

## Performance Testing

### Load Testing (Optional)

```bash
# Install Apache Bench (if not installed)
# Ubuntu: sudo apt-get install apache2-utils
# macOS: brew install httpie

# Test concurrent requests
ab -n 100 -c 10 http://localhost:8080/health
```

### Memory Usage Monitoring

```bash
# Monitor Go application memory
go tool pprof http://localhost:8080/debug/pprof/heap
```

## Success Criteria

✅ Backend starts without errors on port 8080
✅ Frontend starts without errors on port 3000
✅ Database migrations run successfully
✅ Health endpoint returns 200 OK
✅ Security headers are present in all responses
✅ Rate limiting blocks excessive requests
✅ User registration and login work via API
✅ User registration and login work via UI
✅ Item creation works for authenticated users
✅ Bidding functionality works
✅ Security events are logged properly
✅ Error handling works correctly
✅ Input sanitization prevents XSS/injection

## Next Steps

After successful manual testing:

1. Check security logs for any issues
2. Consider load testing for production readiness
3. Review SECURITY.md for production deployment guidelines
4. Deploy to production environment
5. Set up monitoring and alerting
