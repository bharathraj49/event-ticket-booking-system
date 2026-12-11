
const express = require("express");
const router = express.Router();

const {
  createEvent,
  updateEvent,
  deleteEvent,
  getEvents
} = require("../controllers/eventController");

const {
  bookTickets,
  addSeats
} = require("../controllers/bookingController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

router.use(protect);


router.post("/", adminOnly, createEvent);
router.put("/:id", adminOnly, updateEvent);
router.delete("/:id", adminOnly, deleteEvent);


router.post("/:id/book", bookTickets);
router.post("/:id/add-seats", adminOnly, addSeats);

router.get("/", getEvents);

module.exports = router;
