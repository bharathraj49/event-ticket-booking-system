
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function Events() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [tickets, setTickets] = useState({});

  const [filters, setFilters] = useState({
    name: "",
    venue: "",
    category: "",
    startDate: "",
    endDate: "",
    minPrice: "",
    maxPrice: "",
  });

  const fetchEvents = async (searchFilters = filters) => {
    setLoading(true);
    setError("");

    try {
      const params = {};

      Object.entries(searchFilters).forEach(([key, value]) => {
        if (value !== "") {
          params[key] = value;
        }
      });

      const response = await api.get("/events", { params });
      const data = response.data;

      setEvents(Array.isArray(data) ? data : data.events || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setMessage("");
    fetchEvents();
  };

  const clearFilters = () => {
    const emptyFilters = {
      name: "",
      venue: "",
      category: "",
      startDate: "",
      endDate: "",
      minPrice: "",
      maxPrice: "",
    };

    setFilters(emptyFilters);
    setMessage("");
    fetchEvents(emptyFilters);
  };

  const handleBooking = async (eventId) => {
    setMessage("");

    try {
      const quantity = Number(tickets[eventId] || 1);

      if (!Number.isInteger(quantity) || quantity < 1) {
        setMessage("Enter a valid ticket quantity");
        return;
      }

      const response = await api.post(`/events/${eventId}/book`, {
        tickets: quantity,
      });

      setMessage(response.data.message || "Booking successful!");
      await fetchEvents();
    } catch (err) {
      setMessage(err.response?.data?.message || "Booking failed");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="bg-white shadow px-8 py-5 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-blue-700">EventBook</h1>

        <div className="flex items-center gap-5">
          <span className="font-medium">{user?.name}</span>

          <button
            onClick={() => navigate("/my-bookings")}
            className="text-blue-600 font-semibold"
          >
            My Bookings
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
          Discover Events
        </h2>

        <p className="text-gray-500 mb-6">
          Find and book your favourite events.
        </p>

        <form
          onSubmit={handleSearch}
          className="bg-white rounded-xl shadow p-6 mb-8"
        >
          <h3 className="text-xl font-semibold mb-4">Search and Filters</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              name="name"
              placeholder="Event name"
              value={filters.name}
              onChange={handleFilterChange}
              className="border p-3 rounded-lg"
            />

            <input
              name="venue"
              placeholder="Venue"
              value={filters.venue}
              onChange={handleFilterChange}
              className="border p-3 rounded-lg"
            />

            <select
              name="category"
              value={filters.category}
              onChange={handleFilterChange}
              className="border p-3 rounded-lg"
            >
              <option value="">All Categories</option>
              <option value="CONCERT">Concert</option>
              <option value="CONFERENCE">Conference</option>
              <option value="SPORTS">Sports</option>
              <option value="THEATRE">Theatre</option>
              <option value="OTHER">Other</option>
            </select>

            <div>
              <label className="block text-sm mb-1">Start Date</label>
              <input
                type="date"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="border p-3 rounded-lg w-full"
              />
            </div>

            <div>
              <label className="block text-sm mb-1">End Date</label>
              <input
                type="date"
                name="endDate"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="border p-3 rounded-lg w-full"
              />
            </div>

            <input
              type="number"
              name="minPrice"
              min="0"
              placeholder="Minimum price"
              value={filters.minPrice}
              onChange={handleFilterChange}
              className="border p-3 rounded-lg"
            />

            <input
              type="number"
              name="maxPrice"
              min="0"
              placeholder="Maximum price"
              value={filters.maxPrice}
              onChange={handleFilterChange}
              className="border p-3 rounded-lg"
            />
          </div>

          <div className="flex gap-3 mt-5">
            <button
              type="submit"
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
            >
              Search Events
            </button>

            <button
              type="button"
              onClick={clearFilters}
              className="bg-gray-200 px-6 py-3 rounded-lg hover:bg-gray-300"
            >
              Clear Filters
            </button>
          </div>
        </form>

        {message && (
          <p className="bg-blue-100 text-blue-700 p-3 rounded-lg mb-5">
            {message}
          </p>
        )}

        {error && (
          <p className="bg-red-100 text-red-700 p-3 rounded-lg mb-5">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-center py-10">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-gray-500">No upcoming events found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <div
                key={event._id}
                className="bg-white rounded-xl shadow-md p-6"
              >
                <span className="text-sm font-semibold text-blue-600">
                  {event.category}
                </span>

                <h3 className="text-xl font-bold mt-2 mb-3">
                  {event.name}
                </h3>

                <p className="text-gray-600 mb-2">
                  Venue: {event.venue}
                </p>

                <p className="text-gray-600 mb-2">
                  Date: {new Date(event.dateTime).toLocaleString()}
                </p>

                <p className="font-semibold mb-2">
                  Ticket Price: ₹{event.ticketPrice}
                </p>

                <p className="text-green-600 mb-4">
                  Available Seats: {event.availableSeats}
                </p>

                {event.availableSeats > 0 ? (
                  <>
                    <input
                      type="number"
                      min="1"
                      max={event.availableSeats}
                      value={tickets[event._id] ?? 1}
                      onChange={(e) =>
                        setTickets({
                          ...tickets,
                          [event._id]: e.target.value,
                        })
                      }
                      className="w-full border rounded-lg p-2 mb-3"
                    />

                    <button
                      onClick={() => handleBooking(event._id)}
                      className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700"
                    >
                      Book Tickets
                    </button>
                  </>
                ) : (
                  <p className="text-red-600 font-semibold">Sold Out</p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Events;
