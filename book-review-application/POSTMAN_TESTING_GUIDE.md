# Postman Testing Guide for Book Review Application

## Prerequisites
1. Make sure the server is running: `npm start` or `npm run dev`
2. Server should be running on `http://localhost:5000`
3. Open Postman application

## Testing Endpoints

### General Users (No Authentication Required)

#### Task 1: Get all books
- **Method**: GET
- **URL**: `http://localhost:5000/`
- **Expected Response**: JSON object with all books

#### Task 2: Get book by ISBN
- **Method**: GET
- **URL**: `http://localhost:5000/isbn/1`
- **Expected Response**: Book details for ISBN 1

#### Task 3: Get books by Author
- **Method**: GET
- **URL**: `http://localhost:5000/author/Chinua Achebe`
- **Expected Response**: Array of books by Chinua Achebe

#### Task 4: Get books by Title
- **Method**: GET
- **URL**: `http://localhost:5000/title/Things Fall Apart`
- **Expected Response**: Array of books matching the title

#### Task 5: Get book reviews
- **Method**: GET
- **URL**: `http://localhost:5000/review/1`
- **Expected Response**: Reviews for book with ISBN 1

#### Task 6: Register a new user
- **Method**: POST
- **URL**: `http://localhost:5000/register`
- **Headers**:
  - `Content-Type: application/json`
- **Body** (raw JSON):
```json
{
  "username": "testuser",
  "password": "testpass123"
}
```
- **Expected Response**: Success message

#### Task 7: Login as registered user
- **Method**: POST
- **URL**: `http://localhost:5000/customer/login`
- **Headers**:
  - `Content-Type: application/json`
- **Body** (raw JSON):
```json
{
  "username": "testuser",
  "password": "testpass123"
}
```
- **Expected Response**: Login success message with JWT token
- **Important**: Save the session cookie for authenticated requests

### Authenticated Users (Login Required)

**Note**: For Tasks 8-9, you must be logged in first. After logging in (Task 7), Postman will automatically save the session cookie.

#### Task 8: Add/Modify a book review
- **Method**: PUT
- **URL**: `http://localhost:5000/customer/auth/review/1`
- **Headers**:
  - `Content-Type: application/json`
- **Body** (raw JSON):
```json
{
  "review": "This is an excellent book! Highly recommended."
}
```
- **Expected Response**: Success message with updated reviews

#### Task 9: Delete a book review
- **Method**: DELETE
- **URL**: `http://localhost:5000/customer/auth/review/1`
- **Expected Response**: Success message with remaining reviews

### Async Operations (Promises/Async-Await)

#### Task 10: Get all books using async callback
- **Method**: GET
- **URL**: `http://localhost:5000/async/books`
- **Expected Response**: JSON object with all books (using Promises)

#### Task 11: Search by ISBN using Promises
- **Method**: GET
- **URL**: `http://localhost:5000/async/isbn/1`
- **Expected Response**: Book details for ISBN 1 (using Promises)

#### Task 12: Search by Author using async-await
- **Method**: GET
- **URL**: `http://localhost:5000/async/author/Jane Austen`
- **Expected Response**: Array of books by Jane Austen (using async-await)

#### Task 13: Search by Title using async-await
- **Method**: GET
- **URL**: `http://localhost:5000/async/title/Pride and Prejudice`
- **Expected Response**: Array of books matching the title (using async-await)

## Testing Flow

### Recommended Testing Order:

1. **Test General Endpoints (Tasks 1-5)**
   - Get all books
   - Get book by ISBN
   - Get books by author
   - Get books by title
   - Get book reviews

2. **Test User Registration and Login (Tasks 6-7)**
   - Register a new user
   - Login with the registered user
   - Save the session for authenticated requests

3. **Test Authenticated Endpoints (Tasks 8-9)**
   - Add a review to a book
   - Modify the review (use same endpoint)
   - Delete the review

4. **Test Async Operations (Tasks 10-13)**
   - Get all books (async)
   - Search by ISBN (Promises)
   - Search by Author (async-await)
   - Search by Title (async-await)

## Screenshots to Take

For peer review submission, take screenshots of:
1. Each successful GET request showing the response
2. User registration success
3. User login success with token
4. Adding a book review
5. Modifying a book review
6. Deleting a book review
7. All async operation responses

## Error Cases to Test

1. **Invalid ISBN**: `GET http://localhost:5000/isbn/999`
2. **Non-existent Author**: `GET http://localhost:5000/author/NonExistent`
3. **Register existing user**: Try registering the same username twice
4. **Login with wrong password**: Use incorrect credentials
5. **Unauthorized access**: Try to add review without logging in
6. **Missing fields**: Register/login without username or password

## Tips

- Use Postman Collections to organize your requests
- Save each request in a collection for easy re-testing
- Use Postman's "Tests" tab to automate response validation
- Export your Postman collection for documentation
- Take clear screenshots showing both request and response
