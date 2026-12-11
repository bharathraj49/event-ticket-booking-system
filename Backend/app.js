const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/bookings", require("./routes/bookRoutes"));

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Event Ticket Booking API is running"
    });
});

module.exports = app;