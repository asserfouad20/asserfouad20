// src/pages/ResetPassword.js
import React, { useState } from "react";
import axios from "axios";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { showToast } from "../utils/toast";

const inputClass =
  "w-full bg-[#1a1f26] border border-gray-600 text-gray-200 placeholder-gray-500 rounded-3xl px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ease-in-out outline-none";

const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) return setError("Password must be at least 6 characters long");
    if (password !== confirm) return setError("Passwords do not match");
    setSubmitting(true);
    try {
      const { data } = await axios.post("/api/auth/reset-password", { token, password });
      showToast.success(data.message || "Password reset");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.error || "Could not reset password");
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
          <h2 className="text-xl sm:text-2xl font-bold text-gray-100 text-center mb-6">Choose a new password</h2>

          {!token ? (
            <p className="text-sm text-red-400 text-center">
              This reset link is missing its token. Please request a new one.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="password" className="block text-gray-300 mb-1 font-medium">
                  New password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="confirm" className="block text-gray-300 mb-1 font-medium">
                  Confirm new password
                </label>
                <input
                  id="confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={inputClass}
                />
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 text-white px-4 py-3 rounded-3xl font-semibold hover:bg-blue-700 transition-all duration-300 disabled:opacity-50"
              >
                {submitting ? "Saving…" : "Reset password"}
              </button>
            </form>
          )}

          <div className="text-center mt-6 space-x-4">
            <Link to="/forgot-password" className="text-sm text-blue-400 hover:underline">
              Request a new link
            </Link>
            <Link to="/login" className="text-sm text-blue-400 hover:underline">
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
