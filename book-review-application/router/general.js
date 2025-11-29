const express = require('express');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

// Task 6: Register a new user
public_users.post("/register", (req, res) => {
  const username = req.body.username;
  const password = req.body.password;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  if (isValid(username)) {
    return res.status(400).json({ message: "Username already exists" });
  }

  users.push({ "username": username, "password": password });
  return res.status(200).json({ message: "User registered successfully. You can now login" });
});

// Task 1: Get the book list available in the shop
public_users.get('/', function (req, res) {
  res.send(JSON.stringify(books, null, 4));
});

// Task 2: Get book details based on ISBN
public_users.get('/isbn/:isbn', function (req, res) {
  const isbn = req.params.isbn;
  const book = books[isbn];

  if (book) {
    res.send(JSON.stringify(book, null, 4));
  } else {
    res.status(404).json({ message: "Book not found" });
  }
});

// Task 3: Get book details based on author
public_users.get('/author/:author', function (req, res) {
  const author = req.params.author;
  const booksByAuthor = [];

  for (let isbn in books) {
    if (books[isbn].author.toLowerCase() === author.toLowerCase()) {
      booksByAuthor.push({ isbn: isbn, ...books[isbn] });
    }
  }

  if (booksByAuthor.length > 0) {
    res.send(JSON.stringify(booksByAuthor, null, 4));
  } else {
    res.status(404).json({ message: "No books found by this author" });
  }
});

// Task 4: Get all books based on title
public_users.get('/title/:title', function (req, res) {
  const title = req.params.title;
  const booksByTitle = [];

  for (let isbn in books) {
    if (books[isbn].title.toLowerCase().includes(title.toLowerCase())) {
      booksByTitle.push({ isbn: isbn, ...books[isbn] });
    }
  }

  if (booksByTitle.length > 0) {
    res.send(JSON.stringify(booksByTitle, null, 4));
  } else {
    res.status(404).json({ message: "No books found with this title" });
  }
});

// Task 5: Get book review
public_users.get('/review/:isbn', function (req, res) {
  const isbn = req.params.isbn;
  const book = books[isbn];

  if (book) {
    res.send(JSON.stringify(book.reviews, null, 4));
  } else {
    res.status(404).json({ message: "Book not found" });
  }
});

// Task 10: Get all books using async callback function
public_users.get('/async/books', function (req, res) {
  const getAllBooks = () => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (books) {
          resolve(books);
        } else {
          reject("No books found");
        }
      }, 100);
    });
  };

  getAllBooks()
    .then((booksList) => {
      res.send(JSON.stringify(booksList, null, 4));
    })
    .catch((error) => {
      res.status(500).json({ message: error });
    });
});

// Task 11: Search by ISBN using Promises
public_users.get('/async/isbn/:isbn', function (req, res) {
  const isbn = req.params.isbn;

  const getBookByISBN = (isbn) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const book = books[isbn];
        if (book) {
          resolve(book);
        } else {
          reject("Book not found");
        }
      }, 100);
    });
  };

  getBookByISBN(isbn)
    .then((book) => {
      res.send(JSON.stringify(book, null, 4));
    })
    .catch((error) => {
      res.status(404).json({ message: error });
    });
});

// Task 12: Search by Author using async-await
public_users.get('/async/author/:author', async function (req, res) {
  const author = req.params.author;

  const getBooksByAuthor = (author) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const booksByAuthor = [];
        for (let isbn in books) {
          if (books[isbn].author.toLowerCase() === author.toLowerCase()) {
            booksByAuthor.push({ isbn: isbn, ...books[isbn] });
          }
        }
        if (booksByAuthor.length > 0) {
          resolve(booksByAuthor);
        } else {
          reject("No books found by this author");
        }
      }, 100);
    });
  };

  try {
    const booksList = await getBooksByAuthor(author);
    res.send(JSON.stringify(booksList, null, 4));
  } catch (error) {
    res.status(404).json({ message: error });
  }
});

// Task 13: Search by Title using async-await
public_users.get('/async/title/:title', async function (req, res) {
  const title = req.params.title;

  const getBooksByTitle = (title) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const booksByTitle = [];
        for (let isbn in books) {
          if (books[isbn].title.toLowerCase().includes(title.toLowerCase())) {
            booksByTitle.push({ isbn: isbn, ...books[isbn] });
          }
        }
        if (booksByTitle.length > 0) {
          resolve(booksByTitle);
        } else {
          reject("No books found with this title");
        }
      }, 100);
    });
  };

  try {
    const booksList = await getBooksByTitle(title);
    res.send(JSON.stringify(booksList, null, 4));
  } catch (error) {
    res.status(404).json({ message: error });
  }
});

module.exports.general = public_users;
