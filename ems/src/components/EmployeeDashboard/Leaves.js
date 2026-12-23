import React, { useEffect, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { FaTimes } from "react-icons/fa";
import { formatDay } from "../../utils/tableStyles";
import { showToast } from "../../utils/toast";

const Leaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [filteredLeaves, setFilteredLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchStatus, setSearchStatus] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "" });
  const [balances, setBalances] = useState([]);
  const currentYear = new Date().getFullYear();
  const [balanceYear, setBalanceYear] = useState(currentYear);

  const [formData, setFormData] = useState({
    leaveType: "",
    startDate: "",
    endDate: "",
    reason: "",
  });

  const customStyles = {
    table: {
      style: {
        backgroundColor: "#242b35",
        color: "#e5e7eb",
      },
    },
    headRow: {
      style: {
        backgroundColor: "#1a1f26",
        borderBottom: "2px solid #374151",
        minHeight: "52px",
      },
    },
    headCells: {
      style: {
        fontSize: "14px",
        fontWeight: "600",
        color: "#9ca3af",
        textAlign: "left",
        paddingLeft: "1rem",
      },
    },
    rows: {
      style: {
        backgroundColor: "#242b35",
        borderBottom: "1px solid #374151",
        color: "#e5e7eb",
        "&:hover": {
          backgroundColor: "#2d3748",
        },
      },
    },
    cells: {
      style: {
        color: "#e5e7eb",
        textAlign: "left",
        paddingLeft: "1rem",
      },
    },
    pagination: {
      style: {
        backgroundColor: "#1a1f26",
        borderTop: "1px solid #374151",
        color: "#e5e7eb",
      },
      pageButtonsStyle: {
        fill: "#9ca3af",
        "&:hover": {
          fill: "#3b82f6",
        },
      },
    },
  };

  const columns = [
    {
      name: "SNO",
      selector: (row) => row.sno,
      width: "80px",
    },
    {
      name: "LEAVE TYPE",
      selector: (row) => row.leaveType,
      sortable: true,
    },
    {
      name: "FROM",
      selector: (row) => row.from,
      sortable: true,
    },
    {
      name: "TO",
      selector: (row) => row.to,
      sortable: true,
    },
    {
      name: "DAYS",
      selector: (row) => row.days,
      sortable: true,
      width: "90px",
    },
    {
      name: "DESCRIPTION",
      selector: (row) => row.description,
      cell: (row) => (
        <div className="py-2">
          <div>{row.description}</div>
          {row.adminComment && (
            <div className="text-xs text-gray-400 mt-1">Reviewer note: {row.adminComment}</div>
          )}
        </div>
      ),
      wrap: true,
    },
    {
      name: "APPLIED DATE",
      selector: (row) => row.appliedDate,
      sortable: true,
    },
    {
      name: "STATUS",
      selector: (row) => row.status,
      cell: (row) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold border ${
            row.status === "Approved"
              ? "bg-green-700/30 text-green-300 border-green-600/50"
              : row.status === "Rejected"
              ? "bg-red-700/30 text-red-300 border-red-600/50"
              : row.status === "Cancelled"
              ? "bg-gray-700/30 text-gray-400 border-gray-600/50"
              : "bg-yellow-700/30 text-yellow-300 border-yellow-600/50"
          }`}
        >
          {row.status}
        </span>
      ),
      sortable: true,
    },
    {
      name: "ACTIONS",
      cell: (row) =>
        row.status === "Pending" ? (
          <button
            onClick={() => handleCancel(row._id)}
            className="bg-gray-600 text-white px-3 py-1 rounded-lg text-xs font-semibold hover:bg-red-600 transition-colors"
          >
            Cancel
          </button>
        ) : (
          <span className="text-gray-500 text-xs">—</span>
        ),
      width: "110px",
    },
  ];

  const fetchBalance = async () => {
    try {
      const { data } = await axios.get(`/api/leave/balance?year=${balanceYear}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (data.success) setBalances(data.balances);
    } catch (error) {
      console.error("Error fetching leave balance:", error);
    }
  };

  const handleCancel = (leaveId) => {
    showToast.confirm("Cancel this leave request?", async () => {
      try {
        const { data } = await axios.put(
          `/api/leave/${leaveId}/cancel`,
          {},
          { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
        );
        if (data.success) {
          setToast({ show: true, message: "Leave request cancelled", type: "success" });
          fetchLeaves();
          fetchBalance();
        }
      } catch (error) {
        setToast({
          show: true,
          message: error.response?.data?.error || "Failed to cancel leave",
          type: "error",
        });
      }
    });
  };

  useEffect(() => {
    fetchLeaves();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [balanceYear]);

  useEffect(() => {
    if (searchStatus === "") {
      setFilteredLeaves(leaves);
    } else {
      setFilteredLeaves(
        leaves.filter((leave) =>
          leave.status.toLowerCase().includes(searchStatus.toLowerCase())
        )
      );
    }
  }, [searchStatus, leaves]);

  useEffect(() => {
    if (toast.show) {
      const id = setTimeout(
        () => setToast((t) => ({ ...t, show: false })),
        3000
      );
      return () => clearTimeout(id);
    }
  }, [toast.show]);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        "/api/leave/employee",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        const mappedLeaves = response.data.leaves.map((leave, index) => ({
          _id: leave._id,
          sno: index + 1,
          leaveType: leave.leaveType,
          from: formatDay(leave.startDate),
          to: formatDay(leave.endDate),
          days: leave.days ?? "",
          description: leave.reason,
          adminComment: leave.adminComment || "",
          appliedDate: new Date(leave.appliedAt).toLocaleDateString(),
          status: leave.status,
        }));
        setLeaves(mappedLeaves);
        setFilteredLeaves(mappedLeaves);
      }
    } catch (error) {
      console.error("Error fetching leaves:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        "/api/leave/apply",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        setToast({
          show: true,
          message: "Leave application submitted successfully!",
          type: "success",
        });
        setShowModal(false);
        setFormData({
          leaveType: "",
          startDate: "",
          endDate: "",
          reason: "",
        });
        fetchLeaves(); // Refresh the list
        fetchBalance();
      }
    } catch (error) {
      console.error("Error applying for leave:", error);
      setToast({
        show: true,
        message: error.response?.data?.error || "Failed to apply for leave",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 relative">
      {/* Toast */}
      {toast.show && (
        <div
          className={`
            fixed top-0 left-0 sm:top-4 sm:left-4 lg:top-6 lg:left-6 z-50
            transform transition-transform transition-opacity duration-300 ease-out
            ${
              toast.show
                ? "translate-x-0 translate-y-0 opacity-100"
                : "-translate-x-full -translate-y-full opacity-0"
            }
            ${toast.type === "success" ? "bg-green-500" : "bg-red-500"}
            text-white px-4 py-2 rounded
            text-sm sm:text-base
          `}
        >
          {toast.message}
        </div>
      )}

      {/* Header */}
      <h2 className="text-2xl font-bold mb-6 text-gray-100">Manage Leaves</h2>

      {/* Leave balance for the current year */}
      {balances.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-sm font-semibold text-gray-400">Leave balance</h3>
            <select
              aria-label="Balance year"
              value={balanceYear}
              onChange={(e) => setBalanceYear(Number(e.target.value))}
              className="bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-lg px-2 py-0.5 text-sm"
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {balances.map((b) => (
              <div key={b.leaveType} className="bg-[#242b35] border border-gray-700/50 rounded-xl p-4 shadow-lg">
                <p className="text-xs text-gray-400">{b.leaveType}</p>
                <p className="text-2xl font-bold text-gray-100">
                  {b.remaining}
                  <span className="text-sm font-normal text-gray-500"> / {b.allowance} days</span>
                </p>
                <div className="w-full h-1.5 bg-gray-700 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-blue-500"
                    style={{ width: `${b.allowance ? Math.min(100, ((b.used + b.pending) / b.allowance) * 100) : 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-500 mt-1">
                  {b.used} used{b.pending ? ` · ${b.pending} pending` : ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search and Add Button */}
      <div className="flex justify-between items-center mb-4">
        <input
          type="text"
          placeholder="Search By Status"
          value={searchStatus}
          onChange={(e) => setSearchStatus(e.target.value)}
          className="mt-1 block w-64 bg-[#1a1f26] border border-gray-600 text-gray-200 placeholder-gray-500 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ease-in-out"
        />
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-all duration-300 ease-in-out transform hover:scale-105 active:scale-95 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-[#0f1419]"
        >
          Add Leave
        </button>
      </div>

      {/* Table */}
      <div className="bg-[#242b35] rounded-xl shadow-lg overflow-hidden border border-gray-700/50">
        <DataTable
          columns={columns}
          data={filteredLeaves}
          customStyles={customStyles}
          progressPending={loading}
          pagination
          noDataComponent="No leave records found"
        />
      </div>

      {/* Add Leave Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-[#242b35] border border-gray-700/50 rounded-3xl shadow-2xl p-8 w-full max-w-3xl relative">
            {/* Close Button */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-300"
            >
              <FaTimes className="text-2xl" />
            </button>

            {/* Modal Header */}
            <h3 className="text-2xl font-bold mb-6 text-gray-100">Apply for Leave</h3>

            {/* Form */}
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Leave Type */}
              <div>
                <label
                  htmlFor="leaveType"
                  className="block text-sm font-medium text-gray-300"
                >
                  Leave Type
                </label>
                <select
                  id="leaveType"
                  name="leaveType"
                  value={formData.leaveType}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ease-in-out"
                >
                  <option value="">Select Leave Type</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Maternity Leave">Maternity Leave</option>
                  <option value="Paternity Leave">Paternity Leave</option>
                </select>
                {formData.leaveType && balances.length > 0 && (
                  <p className="text-xs text-gray-400 mt-1">
                    {balances.find((b) => b.leaveType === formData.leaveType)?.remaining ?? 0} working day(s)
                    left in {balanceYear}. Weekends and public holidays are not counted.
                  </p>
                )}
              </div>

              {/* Start Date */}
              <div>
                <label
                  htmlFor="startDate"
                  className="block text-sm font-medium text-gray-300"
                >
                  From Date
                </label>
                <input
                  type="date"
                  id="startDate"
                  name="startDate"
                  value={formData.startDate}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ease-in-out"
                />
              </div>

              {/* End Date */}
              <div>
                <label
                  htmlFor="endDate"
                  className="block text-sm font-medium text-gray-300"
                >
                  To Date
                </label>
                <input
                  type="date"
                  id="endDate"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ease-in-out"
                />
              </div>

              {/* Reason - Full Width */}
              <div className="md:col-span-2">
                <label
                  htmlFor="reason"
                  className="block text-sm font-medium text-gray-300"
                >
                  Reason
                </label>
                <textarea
                  id="reason"
                  name="reason"
                  value={formData.reason}
                  onChange={handleChange}
                  required
                  rows="3"
                  className="mt-1 block w-full bg-[#1a1f26] border border-gray-600 text-gray-200 placeholder-gray-500 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 ease-in-out"
                  placeholder="Enter reason for leave"
                />
              </div>

              {/* Submit Button - Full Width */}
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-all duration-300 ease-in-out transform hover:scale-105 active:scale-95 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-[#242b35] ${
                    submitting
                      ? "opacity-50 cursor-not-allowed transform-none"
                      : ""
                  }`}
                >
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaves;
