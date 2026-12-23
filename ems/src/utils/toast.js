// src/utils/toast.js
import { toast } from "react-toastify";

/**
 * Custom toast utility wrapping react-toastify.
 * Provides success, error, info, warning and a confirm dialog via toasts.
 */

const defaultOptions = {
  position: "top-right",
  autoClose: 3000,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
};

export const showToast = {
  success: (message, options = {}) => {
    toast.success(message, { ...defaultOptions, ...options });
  },

  error: (message, options = {}) => {
    toast.error(message, { ...defaultOptions, ...options });
  },

  info: (message, options = {}) => {
    toast.info(message, { ...defaultOptions, ...options });
  },

  warning: (message, options = {}) => {
    toast.warning(message, { ...defaultOptions, ...options });
  },

  /**
   * Show a confirmation toast with Yes/No buttons.
   * @param {string} message - The confirmation message
   * @param {Function} onConfirm - Called when user clicks "Yes"
   * @param {Function} [onCancel] - Called when user clicks "No"
   */
  confirm: (message, onConfirm, onCancel) => {
    toast(
      ({ closeToast }) => (
        <div className="toast-confirm">
          <p className="toast-confirm-message">{message}</p>
          <div className="toast-confirm-buttons">
            <button
              className="toast-confirm-btn toast-confirm-yes"
              onClick={() => {
                closeToast();
                if (onConfirm) onConfirm();
              }}
            >
              Yes
            </button>
            <button
              className="toast-confirm-btn toast-confirm-no"
              onClick={() => {
                closeToast();
                if (onCancel) onCancel();
              }}
            >
              No
            </button>
          </div>
        </div>
      ),
      {
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        closeButton: false,
        className: "toast-confirm-container",
      }
    );
  },
};
