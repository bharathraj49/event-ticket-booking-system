
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Event = require("../models/Event");

// Book tickets
const bookTickets = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const tickets = req.body.tickets;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid event ID"
      });
    }

    if (!Number.isInteger(tickets) || tickets < 1) {
      return res.status(400).json({
        message: "Tickets must be a whole number greater than zero"
      });
    }

    let result = null;

    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        {
          _id: id,
          dateTime: { $gt: new Date() },
          availableSeats: { $gte: tickets }
        },
        {
          $inc: { availableSeats: -tickets }
        },
        {
          returnDocument: "after",
          session
        }
      );

      if (!event) {
        const existingEvent = await Event.findById(id).session(session);

        if (!existingEvent) {
          result = {
            status: 404,
            message: "Event not found"
          };
        } else if (existingEvent.dateTime <= new Date()) {
          result = {
            status: 400,
            message: "Cannot book tickets for a past event"
          };
        } else {
          result = {
            status: 409,
            message: "Not enough seats available"
          };
        }

        return;
      }

      const totalAmount = event.ticketPrice * tickets;

      const booking = new Booking({
        user: req.user._id,
        event: event._id,
        tickets,
        ticketPrice: event.ticketPrice,
        totalAmount,
        status: "CONFIRMED"
      });

      await booking.save({ session });

      result = {
        status: 201,
        message: "Tickets booked successfully",
        booking
      };
    });

    return res.status(result.status).json(result);

  } catch (error) {
    return res.status(500).json({
      message: "Booking failed",
      error: error.message
    });
  } finally {
    await session.endSession();
  }
};

// Get logged-in user's bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id
    })
      .populate("event", "eventCode name venue category dateTime")
      .sort({ bookingDate: -1 });

    return res.status(200).json({
      count: bookings.length,
      bookings
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch bookings",
      error: error.message
    });
  }
};

// Cancel booking
const cancelBooking = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid booking ID"
      });
    }

    let result = null;

    await session.withTransaction(async () => {
      const booking = await Booking.findOne({
        _id: id,
        user: req.user._id
      }).session(session);

      if (!booking) {
        result = {
          status: 404,
          message: "Booking not found"
        };
        return;
      }

      if (booking.status === "CANCELLED") {
        result = {
          status: 409,
          message: "Booking has already been cancelled"
        };
        return;
      }

      const event = await Event.findById(booking.event).session(session);

      if (!event) {
        result = {
          status: 404,
          message: "Associated event not found"
        };
        return;
      }

      if (event.dateTime <= new Date()) {
        result = {
          status: 400,
          message: "Cannot cancel booking after the event has started"
        };
        return;
      }

      const updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: id,
          user: req.user._id,
          status: "CONFIRMED"
        },
        {
          $set: { status: "CANCELLED" }
        },
        {
          returnDocument: "after",
          session
        }
      );

      if (!updatedBooking) {
        result = {
          status: 409,
          message: "Booking has already been cancelled"
        };
        return;
      }

      await Event.updateOne(
        { _id: event._id },
        {
          $inc: { availableSeats: booking.tickets }
        },
        { session }
      );

      result = {
        status: 200,
        message: "Booking cancelled successfully",
        booking: updatedBooking
      };
    });

    return res.status(result.status).json(result);

  } catch (error) {
    return res.status(500).json({
      message: "Cancellation failed",
      error: error.message
    });
  } finally {
    await session.endSession();
  }
};

// Admin adds seats to an event
const addSeats = async (req, res) => {
  try {
    const { id } = req.params;
    const seats = req.body.seats;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid event ID"
      });
    }

    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({
        message: "Seats must be a whole number greater than zero"
      });
    }

    const event = await Event.findOneAndUpdate(
      {
        _id: id,
        dateTime: { $gt: new Date() }
      },
      {
        $inc: { availableSeats: seats }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!event) {
      const existingEvent = await Event.findById(id);

      if (!existingEvent) {
        return res.status(404).json({
          message: "Event not found"
        });
      }

      return res.status(400).json({
        message: "Cannot add seats to an event that has already started"
      });
    }

    return res.status(200).json({
      message: "Seats added successfully",
      event
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to add seats",
      error: error.message
    });
  }
};

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
  addSeats
};
