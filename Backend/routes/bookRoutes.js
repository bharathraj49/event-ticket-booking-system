
const express = require("express");
const router = express.Router();

const {
  getMyBookings,
  cancelBooking
} = require("../controllers/bookingController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/me", getMyBookings);
router.post("/:id/cancel", cancelBooking);

module.exports = router;
