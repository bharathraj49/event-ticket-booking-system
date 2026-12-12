
const Event = require("../models/Event");
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const validateEvent = (data, isUpdate = false) => {
  const requiredFields = [
    "eventCode",
    "name",
    "venue",
    "category",
    "dateTime",
    "ticketPrice",
    "availableSeats"
  ];

  if (!isUpdate) {
    for (const field of requiredFields) {
      if (data[field] === undefined || data[field] === null || data[field] === "") {
        return `${field} is required`;
      }
    }
  }

  if (data.eventCode !== undefined && !String(data.eventCode).trim()) {
    return "Event code cannot be empty";
  }

  if (data.name !== undefined && !String(data.name).trim()) {
    return "Event name cannot be empty";
  }

  if (data.venue !== undefined && !String(data.venue).trim()) {
    return "Venue cannot be empty";
  }

  if (
    data.category !== undefined &&
    !["CONCERT", "CONFERENCE", "SPORTS", "THEATRE", "OTHER"].includes(
      String(data.category).toUpperCase()
    )
  ) {
    return "Invalid event category";
  }

  if (data.dateTime !== undefined) {
    const date = new Date(data.dateTime);

    if (Number.isNaN(date.getTime())) {
      return "Invalid event date";
    }

    if (date <= new Date()) {
      return "Event date must be in the future";
    }
  }

  if (
    data.ticketPrice !== undefined &&
    (!Number.isFinite(Number(data.ticketPrice)) || Number(data.ticketPrice) < 0)
  ) {
    return "Ticket price must be a valid non-negative number";
  }

  if (
    data.availableSeats !== undefined &&
    (!Number.isInteger(Number(data.availableSeats)) ||
      Number(data.availableSeats) < 0)
  ) {
    return "Available seats must be a non-negative whole number";
  }

  return null;
};

const createEvent = async (req, res) => {
  try {
    const error = validateEvent(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const event = await Event.create({
      eventCode: req.body.eventCode,
      name: req.body.name,
      venue: req.body.venue,
      category: req.body.category.toUpperCase(),
      dateTime: req.body.dateTime,
      ticketPrice: Number(req.body.ticketPrice),
      availableSeats: Number(req.body.availableSeats)
    });

    return res.status(201).json({
      message: "Event created successfully",
      event
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Event code already exists"
      });
    }

    return res.status(500).json({
      message: "Failed to create event",
      error: error.message
    });
  }
};

const updateEvent = async (req, res) => {
  try {
    const allowedFields = [
      "eventCode",
      "name",
      "venue",
      "category",
      "dateTime",
      "ticketPrice",
      "availableSeats"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "Provide at least one valid field to update"
      });
    }

    const error = validateEvent(updates, true);

    if (error) {
      return res.status(400).json({ message: error });
    }

    if (updates.category) {
      updates.category = updates.category.toUpperCase();
    }

    if (updates.eventCode) {
      updates.eventCode = updates.eventCode.toUpperCase();
    }

    if (updates.ticketPrice !== undefined) {
      updates.ticketPrice = Number(updates.ticketPrice);
    }

    if (updates.availableSeats !== undefined) {
      updates.availableSeats = Number(updates.availableSeats);
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      {
        returnDocument: "after",
        runValidators: true
       
      }
    );

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    return res.status(200).json({
      message: "Event updated successfully",
      event
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Event code already exists"
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid event ID" });
    }

    return res.status(500).json({
      message: "Failed to update event",
      error: error.message
    });
  }
};

const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    return res.status(200).json({
      message: "Event deleted successfully"
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid event ID" });
    }

    return res.status(500).json({
      message: "Failed to delete event",
      error: error.message
    });
  }
};

const getEvents = async (req, res) => {
  try {
    const {
      name,
      venue,
      category,
      startDate,
      endDate,
      minPrice,
      maxPrice
    } = req.query;

    const filter = {
      dateTime: { $gt: new Date() }
    };

    if (name) {
      filter.name = {
        $regex: escapeRegex(name.trim()),
        $options: "i"
      };
    }

    if (venue) {
      filter.venue = {
        $regex: escapeRegex(venue.trim()),
        $options: "i"
      };
    }

    if (category) {
      const normalizedCategory = category.toUpperCase();

      if (
        !["CONCERT", "CONFERENCE", "SPORTS", "THEATRE", "OTHER"].includes(
          normalizedCategory
        )
      ) {
        return res.status(400).json({ message: "Invalid event category" });
      }

      filter.category = normalizedCategory;
    }

    if (startDate || endDate) {
      const dateFilter = { $gt: new Date() };

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({ message: "Invalid start date" });
        }

        dateFilter.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({ message: "Invalid end date" });
        }

        // Include the entire end date when YYYY-MM-DD is supplied
        if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
          end.setUTCHours(23, 59, 59, 999);
        }

        dateFilter.$lte = end;
      }

      if (
        dateFilter.$gte &&
        dateFilter.$lte &&
        dateFilter.$gte > dateFilter.$lte
      ) {
        return res.status(400).json({
          message: "Start date cannot be after end date"
        });
      }

      filter.dateTime = dateFilter;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter = {};

      if (minPrice !== undefined) {
        const min = Number(minPrice);

        if (!Number.isFinite(min) || min < 0) {
          return res.status(400).json({ message: "Invalid minimum price" });
        }

        priceFilter.$gte = min;
      }

      if (maxPrice !== undefined) {
        const max = Number(maxPrice);

        if (!Number.isFinite(max) || max < 0) {
          return res.status(400).json({ message: "Invalid maximum price" });
        }

        priceFilter.$lte = max;
      }

      if (
        priceFilter.$gte !== undefined &&
        priceFilter.$lte !== undefined &&
        priceFilter.$gte > priceFilter.$lte
      ) {
        return res.status(400).json({
          message: "Minimum price cannot exceed maximum price"
        });
      }

      filter.ticketPrice = priceFilter;
    }

    const events = await Event.find(filter).sort({ dateTime: 1 });

    return res.status(200).json({
      count: events.length,
      events
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch events",
      error: error.message
    });
  }
};

module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
  getEvents
};
