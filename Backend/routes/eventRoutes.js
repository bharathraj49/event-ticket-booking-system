
const express = require("express");
const router = express.Router();

const {
  createEvent,
  updateEvent,
  deleteEvent,
  getEvents
} = require("../controllers/eventController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", adminOnly, createEvent);
router.put("/:id", adminOnly, updateEvent);
router.delete("/:id", adminOnly, deleteEvent);


router.get("/", getEvents);

module.exports = router;
