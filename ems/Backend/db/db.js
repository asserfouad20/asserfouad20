import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

// One shared connection per process. On serverless hosts (Vercel) every new
// instance starts without a connection, so requests wait for this promise
// (see the middleware in index.js) and warm instances reuse it.
let connection = null;

export default function connectToDatabase() {
  if (!connection) {
    connection = mongoose
      .connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 10000 })
      .then((m) => {
        console.log("MongoDB connected!");
        return m;
      })
      .catch((err) => {
        console.error("MongoDB connection error:", err.message);
        connection = null; // try again on the next request
        throw err;
      });
  }
  return connection;
}
