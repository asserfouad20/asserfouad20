# Screenshot Guide for Submission

## Required Screenshots for Each Task

Make sure your server is running: `node index.js` in the book-review-application directory.

---

### Task 1: Get all books (1-getallbooks.png)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/`
- Click Send

**Screenshot should show:**
- The request URL
- The JSON response with all 10 books
- Status: 200 OK

---

### Task 2: Get books by ISBN (2-getbooksbyISBN.png)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/isbn/1`
- Click Send

**Screenshot should show:**
- The request URL
- Book details for "Things Fall Apart" by Chinua Achebe
- Status: 200 OK

---

### Task 3: Get books by Author (3-getbooksbyauthor.png)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/author/Jane Austen`
- Click Send

**Screenshot should show:**
- The request URL
- Array with "Pride and Prejudice" book details
- Status: 200 OK

---

### Task 4: Get books by Title (4-getbooksbytitle.png)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/title/Pride`
- Click Send

**Screenshot should show:**
- The request URL
- Array with books matching "Pride" in title
- Status: 200 OK

---

### Task 5: Get book review (5-getbookreview.png)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/review/1`
- Click Send

**Screenshot should show:**
- The request URL
- Reviews object (may be empty {} or contain reviews)
- Status: 200 OK

---

### Task 6: Register new user (6-register.png)
**Postman Setup:**
- Method: `POST`
- URL: `http://localhost:5000/register`
- Headers:
  - Key: `Content-Type`
  - Value: `application/json`
- Body (select raw, JSON):
```json
{
  "username": "demouser",
  "password": "password123"
}
```
- Click Send

**Screenshot should show:**
- The request URL and method (POST)
- The request body with username and password
- Response: `"User registered successfully. You can now login"`
- Status: 200 OK

---

### Task 7: Login as registered user (7-login.png)
**Postman Setup:**
- Method: `POST`
- URL: `http://localhost:5000/customer/login`
- Headers:
  - Key: `Content-Type`
  - Value: `application/json`
- Body (select raw, JSON):
```json
{
  "username": "demouser",
  "password": "password123"
}
```
- Click Send

**Screenshot should show:**
- The request URL and method (POST)
- The request body
- Response with message and JWT token
- Status: 200 OK

**IMPORTANT:** After this request, Postman automatically saves the session cookie. You need this for Tasks 8 and 9.

---

### Task 8: Add/Modify book review (8-reviewadded.png)
**Postman Setup:**
- Method: `PUT`
- URL: `http://localhost:5000/customer/auth/review/1`
- Headers:
  - Key: `Content-Type`
  - Value: `application/json`
- Body (select raw, JSON):
```json
{
  "review": "This is an excellent book! Highly recommended."
}
```
- Click Send

**Screenshot should show:**
- The request URL and method (PUT)
- The request body with the review
- Response: `"Review successfully added/updated"`
- Reviews object showing your username and review
- Status: 200 OK

**NOTE:** You must be logged in (Task 7) before this works!

---

### Task 9: Delete book review (9-deletereview.png)
**Postman Setup:**
- Method: `DELETE`
- URL: `http://localhost:5000/customer/auth/review/1`
- Click Send

**Screenshot should show:**
- The request URL and method (DELETE)
- Response: `"Review successfully deleted"`
- Reviews object (should be empty or without your review)
- Status: 200 OK

**NOTE:** You must have added a review (Task 8) before you can delete it!

---

### Task 10: Get all books using async (Screenshot not shown in submission form, but implement it)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/async/books`
- Click Send

**Screenshot should show:**
- The request URL
- JSON response with all books (using Promises)
- Status: 200 OK

---

### Task 11: Search by ISBN using Promises (Screenshot not shown in submission form, but implement it)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/async/isbn/1`
- Click Send

**Screenshot should show:**
- The request URL
- Book details (using Promises)
- Status: 200 OK

---

### Task 12: Search by Author using async-await (Screenshot not shown in submission form, but implement it)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/async/author/Jane Austen`
- Click Send

**Screenshot should show:**
- The request URL
- Array of books by Jane Austen (using async-await)
- Status: 200 OK

---

### Task 13: Search by Title using async-await (Screenshot not shown in submission form, but implement it)
**Postman Setup:**
- Method: `GET`
- URL: `http://localhost:5000/async/title/Pride`
- Click Send

**Screenshot should show:**
- The request URL
- Array of books matching title (using async-await)
- Status: 200 OK

---

### Task 14: Submit GitHub Repository Link
**GitHub URL:**
```
https://github.com/asserfouad20/book-review-application
```

Copy this URL and paste it in the Task 14 URL field.

---

## Tips for Taking Screenshots

1. **Capture the entire Postman window** showing:
   - Request method and URL
   - Request headers (if applicable)
   - Request body (if applicable)
   - Response body
   - Status code

2. **Save screenshots with exact names** as specified:
   - 1-getallbooks.png
   - 2-getbooksbyISBN.png
   - 3-getbooksbyauthor.png
   - 4-getbooksbytitle.png
   - 5-getbookreview.png
   - 6-register.png
   - 7-login.png
   - 8-reviewadded.png
   - 9-deletereview.png

3. **Testing Order:**
   - Do Tasks 1-5 first (no authentication needed)
   - Do Task 6 (register)
   - Do Task 7 (login) - this creates your session
   - Do Task 8 (add review) - uses the session from Task 7
   - Do Task 9 (delete review) - uses the session from Task 7
   - Do Tasks 10-13 (async operations)

4. **If Task 8 or 9 fails with "User not logged in":**
   - Go back and do Task 7 (login) again
   - Then immediately do Task 8 or 9

---

## Quick Testing Checklist

- [ ] Server is running on port 5000
- [ ] Task 1: GET all books ✓
- [ ] Task 2: GET book by ISBN ✓
- [ ] Task 3: GET books by author ✓
- [ ] Task 4: GET books by title ✓
- [ ] Task 5: GET book reviews ✓
- [ ] Task 6: POST register user ✓
- [ ] Task 7: POST login user ✓
- [ ] Task 8: PUT add/modify review (must login first) ✓
- [ ] Task 9: DELETE review (must login first) ✓
- [ ] Task 10: GET books async ✓
- [ ] Task 11: GET ISBN with Promises ✓
- [ ] Task 12: GET author async-await ✓
- [ ] Task 13: GET title async-await ✓
- [ ] Task 14: Submit GitHub URL ✓
