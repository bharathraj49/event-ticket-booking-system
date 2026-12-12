
require("./setup");

const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

describe("Booking API", () => {
  let userToken;
  let adminToken;
  let userId;
  let eventId;

  const futureDate = () =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await User.deleteMany({});
    await Event.deleteMany({});
    await Booking.deleteMany({});

  
    const userResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "user@example.com",
        password: "password123"
      });

    userToken = userResponse.body.token;
    userId = userResponse.body.user.id;

   
    const adminResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Admin User",
        email: "admin@example.com",
        password: "password123"
      });

    await User.findByIdAndUpdate(
      adminResponse.body.user.id,
      { role: "ADMIN" }
    );

    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@example.com",
        password: "password123"
      });

    adminToken = loginResponse.body.token;

    // Create upcoming event
    const event = await Event.create({
      eventCode: "BOOK001",
      name: "Test Concert",
      venue: "Chennai",
      category: "CONCERT",
      dateTime: futureDate(),
      ticketPrice: 500,
      availableSeats: 100
    });

    eventId = event._id.toString();
  });

  
  test("should book tickets successfully and reduce available seats", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Tickets booked successfully");
    expect(response.body.booking.tickets).toBe(2);
    expect(response.body.booking.totalAmount).toBe(1000);

    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(98);
  });

  
  test("should reject booking when tickets are zero", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 0 });

    expect(response.statusCode).toBe(400);
  });

  
  test("should reject booking when tickets are not a whole number", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1.5 });

    expect(response.statusCode).toBe(400);
  });

 
  test("should reject booking when seats are insufficient", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 101 });

    expect(response.statusCode).toBe(409);

    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(100);
  });

  
  test("should reject booking without authentication", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .send({ tickets: 2 });

    expect(response.statusCode).toBe(401);
  });

  
  test("should return the logged-in user's booking history", async () => {
    await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.bookings[0].tickets).toBe(3);
  });

  
  test("should cancel booking and restore available seats", async () => {
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const bookingId = bookingResponse.body.booking._id;

    const cancelResponse = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(cancelResponse.statusCode).toBe(200);
    expect(cancelResponse.body.booking.status).toBe("CANCELLED");

    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(100);
  });

 
  test("should reject duplicate cancellation", async () => {
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const bookingId = bookingResponse.body.booking._id;

    await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(409);
  });

 
  test("should prevent another user from cancelling a booking", async () => {
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const otherUserResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Other User",
        email: "other@example.com",
        password: "password123"
      });

    const response = await request(app)
      .post(`/api/bookings/${bookingResponse.body.booking._id}/cancel`)
      .set("Authorization", `Bearer ${otherUserResponse.body.token}`);

    expect(response.statusCode).toBe(404);

    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(98);
  });

  
  test("should allow admin to add seats to an event", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.statusCode).toBe(200);
    expect(response.body.event.availableSeats).toBe(150);

    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(150);
  });

  
  test("should prevent normal users from adding seats", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 50 });

    expect(response.statusCode).toBe(403);

    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(100);
  });

 
  test("should reject invalid seat quantity", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 0 });

    expect(response.statusCode).toBe(400);
  });


  test("should reject booking for an event that has already started", async () => {
    await Event.findByIdAndUpdate(eventId, {
      dateTime: new Date(Date.now() - 60 * 60 * 1000)
    });

    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.statusCode).toBe(400);

    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(100);
  });

  
  test("should reject cancellation after the event has started", async () => {
   
    const bookingResponse = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(bookingResponse.statusCode).toBe(201);

    const booking = await Booking.findOne({
      user: userId,
      event: eventId
    });

    
    await Event.findByIdAndUpdate(eventId, {
      dateTime: new Date(Date.now() - 60 * 60 * 1000)
    });

    
    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(response.statusCode).toBe(400);

    
    const updatedBooking = await Booking.findById(booking._id);
    expect(updatedBooking.status).toBe("CONFIRMED");

    
    const updatedEvent = await Event.findById(eventId);
    expect(updatedEvent.availableSeats).toBe(98);
  });
});
