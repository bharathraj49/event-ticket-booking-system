
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  eventCode: "",
  name: "",
  venue: "",
  category: "CONCERT",
  dateTime: "",
  ticketPrice: "",
  availableSeats: "",
};

const toLocalDateTime = (value) => {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [seats, setSeats] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchEvents = async () => {
    try {
      const response = await api.get("/events");
      setEvents(
        Array.isArray(response.data) ? response.data : response.data.events || []
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load events");
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const payload = {
        ...form,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        availableSeats: Number(form.availableSeats),
      };

      if (editingId) {
        await api.put(`/events/${editingId}`, payload);
        setMessage("Event updated successfully");
      } else {
        await api.post("/events", payload);
        setMessage("Event created successfully");
      }

      setForm(initialForm);
      setEditingId(null);
      await fetchEvents();
    } catch (err) {
      setError(err.response?.data?.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (event) => {
    setEditingId(event._id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalDateTime(event.dateTime),
      ticketPrice: event.ticketPrice,
      availableSeats: event.availableSeats,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this event?")) {
      return;
    }

    setMessage("");
    setError("");

    try {
      await api.delete(`/events/${id}`);
      setMessage("Event deleted successfully");
      await fetchEvents();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete event");
    }
  };

  const handleAddSeats = async (id) => {
    const count = Number(seats[id]);

    if (!Number.isInteger(count) || count < 1) {
      setError("Enter a valid whole number of seats");
      return;
    }

    setMessage("");
    setError("");

    try {
      await api.post(`/events/${id}/add-seats`, { seats: count });
      setMessage("Seats added successfully");
      setSeats({ ...seats, [id]: "" });
      await fetchEvents();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add seats");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (user?.role !== "ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white p-8 rounded-xl shadow text-center">
          <h2 className="text-xl font-bold text-red-600">Access Denied</h2>
          <p className="mt-2 text-gray-600">
            Only administrators can access this page.
          </p>
          <button
            onClick={() => navigate("/events")}
            className="mt-4 bg-blue-600 text-white px-5 py-2 rounded-lg"
          >
            Go to Events
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-slate-900 text-white px-6 py-4 flex justify-between">
        <h1 className="text-xl font-bold">Event Booking - Admin</h1>
        <div className="flex items-center gap-4">
          <span>{user?.name}</span>
          <button onClick={handleLogout} className="bg-red-500 px-4 py-2 rounded">
            Logout
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-6">
        <h2 className="text-2xl font-bold mb-5">
          {editingId ? "Update Event" : "Create New Event"}
        </h2>

        {message && (
          <p className="bg-green-100 text-green-700 p-3 rounded mb-4">
            {message}
          </p>
        )}
        {error && (
          <p className="bg-red-100 text-red-700 p-3 rounded mb-4">
            {error}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-xl shadow grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <input
            name="eventCode"
            value={form.eventCode}
            onChange={handleChange}
            placeholder="Event Code"
            required
            className="border p-3 rounded"
          />
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Event Name"
            required
            className="border p-3 rounded"
          />
          <input
            name="venue"
            value={form.venue}
            onChange={handleChange}
            placeholder="Venue"
            required
            className="border p-3 rounded"
          />

          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className="border p-3 rounded"
          >
            <option value="CONCERT">Concert</option>
            <option value="CONFERENCE">Conference</option>
            <option value="SPORTS">Sports</option>
            <option value="THEATRE">Theatre</option>
            <option value="OTHER">Other</option>
          </select>

          <input
            type="datetime-local"
            name="dateTime"
            value={form.dateTime}
            onChange={handleChange}
            required
            className="border p-3 rounded"
          />
          <input
            type="number"
            name="ticketPrice"
            value={form.ticketPrice}
            onChange={handleChange}
            placeholder="Ticket Price"
            min="0"
            step="0.01"
            required
            className="border p-3 rounded"
          />
          <input
            type="number"
            name="availableSeats"
            value={form.availableSeats}
            onChange={handleChange}
            placeholder="Available Seats"
            min="0"
            step="1"
            required
            className="border p-3 rounded"
          />

          <div className="md:col-span-2 flex gap-3">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading
                ? "Saving..."
                : editingId
                ? "Update Event"
                : "Create Event"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(initialForm);
                }}
                className="bg-gray-500 text-white px-6 py-3 rounded-lg"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        <h2 className="text-2xl font-bold mt-10 mb-5">Manage Events</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {events.map((event) => (
            <div key={event._id} className="bg-white p-5 rounded-xl shadow">
              <h3 className="text-lg font-bold">{event.name}</h3>
              <p className="text-gray-600">{event.eventCode}</p>
              <p className="mt-2">Venue: {event.venue}</p>
              <p>Category: {event.category}</p>
              <p>Price: ₹{event.ticketPrice}</p>
              <p>Available seats: {event.availableSeats}</p>
              <p>
                Date: {new Date(event.dateTime).toLocaleString()}
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  onClick={() => handleEdit(event)}
                  className="bg-yellow-500 text-white px-4 py-2 rounded"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(event._id)}
                  className="bg-red-600 text-white px-4 py-2 rounded"
                >
                  Delete
                </button>
              </div>

              <div className="flex gap-2 mt-4">
                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Seats to add"
                  value={seats[event._id] || ""}
                  onChange={(e) =>
                    setSeats({ ...seats, [event._id]: e.target.value })
                  }
                  className="border p-2 rounded w-full"
                />
                <button
                  onClick={() => handleAddSeats(event._id)}
                  className="bg-green-600 text-white px-4 py-2 rounded whitespace-nowrap"
                >
                  Add Seats
                </button>
              </div>
            </div>
          ))}
        </div>

        {events.length === 0 && (
          <p className="text-center text-gray-500 mt-8">
            No upcoming events found.
          </p>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
