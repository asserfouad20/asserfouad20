// src/pages/ForgotPassword.js
import React, { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

const inputClass =
  "w-full bg-[#1a1f26] border border-gray-600 text-gray-200 placeholder-gray-500 rounded-3xl px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ease-in-out outline-none";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [devLink, setDevLink] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");
    setDevLink("");
    try {
      const { data } = await axios.post("/api/auth/forgot-password", { email: email.trim() });
      setMessage(data.message);
      if (data.devResetLink) setDevLink(data.devResetLink);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f1419] via-[#1a1f26] to-[#0f1419] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <h1 className="text-2xl sm:text-3xl text-gray-100 font-bold mb-6 text-center">
          Employee Management System
        </h1>
        <div className="bg-[#242b35] shadow-2xl rounded-3xl px-6 py-8 sm:px-8 sm:py-10 border border-gray-700/50">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-100 text-center mb-2">Forgot password</h2>
          <p className="text-sm text-gray-400 text-center mb-6">
            Enter your email or Employee ID and we'll send you a link to reset your password.
          </p>

          {message ? (
            <div className="space-y-4">
              <div className="bg-green-700/20 border border-green-600/40 text-green-300 rounded-xl px-4 py-3 text-sm">
                {message}
              </div>
              {devLink && (
                <div className="bg-yellow-700/20 border border-yellow-600/40 text-yellow-200 rounded-xl px-4 py-3 text-xs break-all">
                  Development mode (no email server configured):{" "}
                  <a href={devLink} className="underline text-yellow-100">
                    open reset link
                  </a>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-gray-300 mb-1 font-medium">
                  Email or Employee ID
                </label>
                <input
                  id="email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter Email or Employee ID"
                  className={inputClass}
                />
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 text-white px-4 py-3 rounded-3xl font-semibold hover:bg-blue-700 transition-all duration-300 disabled:opacity-50"
              >
                {submitting ? "Sending…" : "Send reset link"}
              </button>
            </form>
          )}

          <div className="text-center mt-6">
            <Link to="/login" className="text-sm text-blue-400 hover:text-blue-300 hover:underline">
              ← Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
