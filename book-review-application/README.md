# Book Review Application

A server-side online book review application built with Node.js and Express.js.

## Project Overview

This application allows users to:
- Browse available books
- Search books by ISBN, author, or title
- View book reviews
- Register and login as users
- Add, modify, and delete book reviews (authenticated users only)

## Tech Stack

- **Backend**: Node.js, Express.js
- **Authentication**: JWT (JSON Web Tokens)
- **Session Management**: express-session
- **Async Operations**: Promises and Async/Await

## Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)
- Postman (for API testing)

## Installation

```bash
# Clone the repository
git clone <repository-url>

# Navigate to project directory
cd book-review-application

# Install dependencies
npm install
```

## Dependencies

- express: ^4.18.1
- express-session: ^1.17.3
- jsonwebtoken: ^8.5.1
- nodemon: ^2.0.19

## Project Structure

```
book-review-application/
├── router/
│   ├── general.js          # Routes for general users
│   ├── auth_users.js       # Routes for authenticated users
│   └── booksdb.js          # Preloaded book database
├── index.js                # Main server file
├── package.json            # Project dependencies
└── README.md               # Project documentation
```

## API Endpoints

### General Users (No Authentication Required)
- `GET /` - Get all books
- `GET /isbn/:isbn` - Get book by ISBN
- `GET /author/:author` - Get books by author
- `GET /title/:title` - Get books by title
- `GET /review/:isbn` - Get book reviews
- `POST /register` - Register new user
- `POST /login` - Login as registered user

### Authenticated Users (JWT Required)
- `PUT /auth/review/:isbn` - Add or modify book review
- `DELETE /auth/review/:isbn` - Delete book review

## Running the Application

```bash
# Development mode with nodemon
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:5000`

## Testing

Use Postman to test all API endpoints. Import the provided Postman collection for pre-configured requests.

## Project Tasks

This project implements 14 tasks across different categories:

### General Users (Tasks 1-7)
1. Get book list available in shop
2. Get books based on ISBN
3. Get all books by Author
4. Get all books based on Title
5. Get book Review
6. Register New user
7. Login as Registered user

### Registered Users (Tasks 8-9)
8. Add/Modify book review
9. Delete book review

### Async Operations with Promises/Async-Await (Tasks 10-13)
10. Get all books using async callback
11. Search by ISBN using Promises
12. Search by Author
13. Search by Title

### Submission (Task 14)
14. GitHub repository submission

## Author

Asser Fouad

## License

This project is part of a course final project submission.
