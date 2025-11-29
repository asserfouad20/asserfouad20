# Book Review Application - API Documentation

## Base URL
```
http://localhost:5000
```

## Table of Contents
1. [General User Endpoints](#general-user-endpoints)
2. [Authentication Endpoints](#authentication-endpoints)
3. [Authenticated User Endpoints](#authenticated-user-endpoints)
4. [Async Operations](#async-operations)

---

## General User Endpoints

### 1. Get All Books (Task 1)
**Endpoint**: `GET /`
**Description**: Retrieve all books available in the shop
**Authentication**: Not required

**Example Request**:
```bash
curl http://localhost:5000/
```

**Example Response**:
```json
{
    "1": {
        "author": "Chinua Achebe",
        "title": "Things Fall Apart",
        "reviews": {}
    },
    "2": {
        "author": "Hans Christian Andersen",
        "title": "Fairy tales",
        "reviews": {}
    }
}
```

---

### 2. Get Book by ISBN (Task 2)
**Endpoint**: `GET /isbn/:isbn`
**Description**: Get book details based on ISBN
**Authentication**: Not required
**URL Parameters**:
- `isbn` (required) - The ISBN number of the book

**Example Request**:
```bash
curl http://localhost:5000/isbn/1
```

**Example Response**:
```json
{
    "author": "Chinua Achebe",
    "title": "Things Fall Apart",
    "reviews": {}
}
```

**Error Response** (404):
```json
{
    "message": "Book not found"
}
```

---

### 3. Get Books by Author (Task 3)
**Endpoint**: `GET /author/:author`
**Description**: Get all books by a specific author
**Authentication**: Not required
**URL Parameters**:
- `author` (required) - The author's name

**Example Request**:
```bash
curl http://localhost:5000/author/Jane%20Austen
```

**Example Response**:
```json
[
    {
        "isbn": "8",
        "author": "Jane Austen",
        "title": "Pride and Prejudice",
        "reviews": {}
    }
]
```

**Error Response** (404):
```json
{
    "message": "No books found by this author"
}
```

---

### 4. Get Books by Title (Task 4)
**Endpoint**: `GET /title/:title`
**Description**: Get all books based on title (supports partial matching)
**Authentication**: Not required
**URL Parameters**:
- `title` (required) - The book title (or part of it)

**Example Request**:
```bash
curl http://localhost:5000/title/Pride
```

**Example Response**:
```json
[
    {
        "isbn": "8",
        "author": "Jane Austen",
        "title": "Pride and Prejudice",
        "reviews": {}
    }
]
```

**Error Response** (404):
```json
{
    "message": "No books found with this title"
}
```

---

### 5. Get Book Reviews (Task 5)
**Endpoint**: `GET /review/:isbn`
**Description**: Get all reviews for a specific book
**Authentication**: Not required
**URL Parameters**:
- `isbn` (required) - The ISBN number of the book

**Example Request**:
```bash
curl http://localhost:5000/review/1
```

**Example Response**:
```json
{
    "testuser": "This is an excellent book!",
    "john_doe": "Great read, highly recommend!"
}
```

**Error Response** (404):
```json
{
    "message": "Book not found"
}
```

---

## Authentication Endpoints

### 6. Register New User (Task 6)
**Endpoint**: `POST /register`
**Description**: Register a new user account
**Authentication**: Not required
**Content-Type**: `application/json`

**Request Body**:
```json
{
    "username": "testuser",
    "password": "testpass123"
}
```

**Example Request**:
```bash
curl -X POST http://localhost:5000/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass123"}'
```

**Success Response** (200):
```json
{
    "message": "User registered successfully. You can now login"
}
```

**Error Responses**:

Missing credentials (400):
```json
{
    "message": "Username and password are required"
}
```

Username already exists (400):
```json
{
    "message": "Username already exists"
}
```

---

### 7. Login as Registered User (Task 7)
**Endpoint**: `POST /customer/login`
**Description**: Login with registered credentials and receive JWT token
**Authentication**: Not required
**Content-Type**: `application/json`

**Request Body**:
```json
{
    "username": "testuser",
    "password": "testpass123"
}
```

**Example Request**:
```bash
curl -X POST http://localhost:5000/customer/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass123"}' \
  -c cookies.txt
```

**Success Response** (200):
```json
{
    "message": "User successfully logged in",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses**:

Missing credentials (400):
```json
{
    "message": "Username and password are required"
}
```

Invalid credentials (401):
```json
{
    "message": "Invalid username or password"
}
```

---

## Authenticated User Endpoints

**Note**: All endpoints under `/customer/auth/*` require authentication. You must login first and include the session cookie in your requests.

### 8. Add/Modify Book Review (Task 8)
**Endpoint**: `PUT /customer/auth/review/:isbn`
**Description**: Add a new review or modify existing review for a book
**Authentication**: Required (JWT)
**Content-Type**: `application/json`
**URL Parameters**:
- `isbn` (required) - The ISBN number of the book

**Request Body**:
```json
{
    "review": "This is an excellent book! Highly recommended."
}
```

**Example Request**:
```bash
curl -X PUT http://localhost:5000/customer/auth/review/1 \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"review":"This is an excellent book!"}'
```

**Success Response** (200):
```json
{
    "message": "Review successfully added/updated",
    "reviews": {
        "testuser": "This is an excellent book!"
    }
}
```

**Error Responses**:

Not logged in (403):
```json
{
    "message": "User not logged in"
}
```

Invalid token (403):
```json
{
    "message": "User not authenticated"
}
```

Missing review (400):
```json
{
    "message": "Review is required"
}
```

Book not found (404):
```json
{
    "message": "Book not found"
}
```

---

### 9. Delete Book Review (Task 9)
**Endpoint**: `DELETE /customer/auth/review/:isbn`
**Description**: Delete your review for a specific book
**Authentication**: Required (JWT)
**URL Parameters**:
- `isbn` (required) - The ISBN number of the book

**Example Request**:
```bash
curl -X DELETE http://localhost:5000/customer/auth/review/1 \
  -b cookies.txt
```

**Success Response** (200):
```json
{
    "message": "Review successfully deleted",
    "reviews": {}
}
```

**Error Responses**:

Not logged in (403):
```json
{
    "message": "User not logged in"
}
```

Book not found (404):
```json
{
    "message": "Book not found"
}
```

Review not found (404):
```json
{
    "message": "Review not found for this user"
}
```

---

## Async Operations

These endpoints use Promises and async-await patterns to demonstrate asynchronous programming.

### 10. Get All Books (Async) (Task 10)
**Endpoint**: `GET /async/books`
**Description**: Get all books using async callback function with Promises
**Authentication**: Not required

**Example Request**:
```bash
curl http://localhost:5000/async/books
```

**Example Response**: Same as endpoint #1

---

### 11. Search by ISBN (Promises) (Task 11)
**Endpoint**: `GET /async/isbn/:isbn`
**Description**: Search for book by ISBN using Promises
**Authentication**: Not required
**URL Parameters**:
- `isbn` (required) - The ISBN number

**Example Request**:
```bash
curl http://localhost:5000/async/isbn/1
```

**Example Response**: Same as endpoint #2

---

### 12. Search by Author (Async-Await) (Task 12)
**Endpoint**: `GET /async/author/:author`
**Description**: Search for books by author using async-await
**Authentication**: Not required
**URL Parameters**:
- `author` (required) - The author's name

**Example Request**:
```bash
curl http://localhost:5000/async/author/Jane%20Austen
```

**Example Response**: Same as endpoint #3

---

### 13. Search by Title (Async-Await) (Task 13)
**Endpoint**: `GET /async/title/:title`
**Description**: Search for books by title using async-await
**Authentication**: Not required
**URL Parameters**:
- `title` (required) - The book title

**Example Request**:
```bash
curl http://localhost:5000/async/title/Pride
```

**Example Response**: Same as endpoint #4

---

## HTTP Status Codes

- `200 OK` - Request successful
- `400 Bad Request` - Invalid request data
- `401 Unauthorized` - Invalid credentials
- `403 Forbidden` - Authentication required or token invalid
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## Testing with cURL

### Complete Testing Flow

1. **Get all books**:
```bash
curl http://localhost:5000/
```

2. **Register a user**:
```bash
curl -X POST http://localhost:5000/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass123"}'
```

3. **Login**:
```bash
curl -X POST http://localhost:5000/customer/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"testpass123"}' \
  -c cookies.txt
```

4. **Add a review**:
```bash
curl -X PUT http://localhost:5000/customer/auth/review/1 \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"review":"Excellent book!"}'
```

5. **Get reviews**:
```bash
curl http://localhost:5000/review/1
```

6. **Delete review**:
```bash
curl -X DELETE http://localhost:5000/customer/auth/review/1 \
  -b cookies.txt
```

---

## Notes

- All responses are in JSON format
- JWT tokens expire after 1 hour
- Session cookies are used to maintain authentication state
- Username and password are required for registration and login
- Reviews are stored per user per book (one review per user per book)
- Case-insensitive search for author and title
