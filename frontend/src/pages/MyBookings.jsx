
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function MyBookings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchBookings = async () => {
    try {
      const response = await api.get("/bookings/me");

      const data = response.data;
      setBookings(Array.isArray(data) ? data : data.bookings || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load bookings"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    setMessage("");
    setError("");

    try {
      const response = await api.post(
        `/bookings/${bookingId}/cancel`
      );

      setMessage(
        response.data.message || "Booking cancelled successfully"
      );

      await fetchBookings();
    } catch (err) {
      setError(
        err.response?.data?.message || "Cancellation failed"
      );
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="bg-white shadow px-8 py-5 flex justify-between items-center">
        <h1
          onClick={() => navigate("/events")}
          className="text-2xl font-bold text-blue-700 cursor-pointer"
        >
          EventBook
        </h1>

        <div className="flex items-center gap-5">
          <span className="font-medium">{user?.name}</span>

          <button
            onClick={() => navigate("/events")}
            className="text-blue-600 font-semibold"
          >
            Browse Events
          </button>

          <button
            onClick={handleLogout}
            className="bg-red-500 text-white px-4 py-2 rounded-lg"
          >
            Logout
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-6">
        <h2 className="text-3xl font-bold text-slate-800 mb-2">
          My Bookings
        </h2>

        <p className="text-gray-500 mb-8">
          View and manage your event tickets.
        </p>

        {message && (
          <div className="bg-green-100 text-green-700 p-3 rounded-lg mb-5">
            {message}
          </div>
        )}

        {error && (
          <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-5">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-center py-10">Loading bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-10 text-center">
            <h3 className="text-xl font-semibold mb-3">
              No bookings yet
            </h3>

            <p className="text-gray-500 mb-5">
              Explore upcoming events and book your tickets.
            </p>

            <button
              onClick={() => navigate("/events")}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg"
            >
              Explore Events
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bookings.map((booking) => (
              <div
                key={booking._id}
                className="bg-white rounded-xl shadow-md p-6"
              >
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm font-semibold text-blue-600">
                    {booking.event?.category || "EVENT"}
                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      booking.status === "CONFIRMED"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                <h3 className="text-xl font-bold mb-3">
                  {booking.event?.name || "Event details unavailable"}
                </h3>

                <p className="text-gray-600 mb-2">
                  Venue: {booking.event?.venue || "N/A"}
                </p>

                <p className="text-gray-600 mb-2">
                  Event Date:{" "}
                  {booking.event?.dateTime
                    ? new Date(booking.event.dateTime).toLocaleString()
                    : "N/A"}
                </p>

                <hr className="my-4" />

                <p className="mb-2">
                  Tickets: <strong>{booking.tickets}</strong>
                </p>

                <p className="mb-2">
                  Price per ticket:{" "}
                  <strong>₹{booking.ticketPrice}</strong>
                </p>

                <p className="mb-2">
                  Total Amount:{" "}
                  <strong className="text-blue-700">
                    ₹{booking.totalAmount}
                  </strong>
                </p>

                <p className="text-sm text-gray-500 mb-4">
                  Booked on:{" "}
                  {new Date(booking.bookingDate).toLocaleString()}
                </p>

                {booking.status === "CONFIRMED" && (
                  <button
                    onClick={() => handleCancel(booking._id)}
                    className="w-full bg-red-500 text-white py-3 rounded-lg hover:bg-red-600"
                  >
                    Cancel Booking
                  </button>
                )}

                {booking.status === "CANCELLED" && (
                  <p className="text-center text-red-500 font-semibold">
                    This booking has been cancelled.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default MyBookings;
