
require("./setup");

const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const Event = require("../models/Event");

describe("Event Management API", () => {
  let adminToken;
  let userToken;

  const futureDate = (days = 10) => {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  };

  const eventData = {
    eventCode: "EVT001",
    name: "Music Festival",
    venue: "Chennai Trade Centre",
    category: "CONCERT",
    dateTime: futureDate(),
    ticketPrice: 1000,
    availableSeats: 100
  };

  
  beforeEach(async () => {
    await User.deleteMany({});
    await Event.deleteMany({});

  
    const userResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Normal User",
        email: "user@example.com",
        password: "password123"
      });

    userToken = userResponse.body.token;

    await request(app)
      .post("/api/auth/register")
      .send({
        name: "Admin User",
        email: "admin@example.com",
        password: "password123"
      });

    
    await User.findOneAndUpdate(
      { email: "admin@example.com" },
      { role: "ADMIN" }
    );

   
    const adminResponse = await request(app)
      .post("/api/auth/login")
      .send({
        email: "admin@example.com",
        password: "password123"
      });

    adminToken = adminResponse.body.token;
  });

  describe("POST /api/events", () => {
    test("should create an event as ADMIN", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(eventData);

      expect(response.statusCode).toBe(201);
      expect(response.body.event.eventCode).toBe("EVT001");
      expect(response.body.event.name).toBe("Music Festival");
    });

    test("should reject event creation as USER", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${userToken}`)
        .send(eventData);

      expect(response.statusCode).toBe(403);
    });

    test("should reject event creation without token", async () => {
      const response = await request(app)
        .post("/api/events")
        .send(eventData);

      expect(response.statusCode).toBe(401);
    });

    test("should reject duplicate event codes", async () => {
      await Event.create(eventData);

      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(eventData);

      expect(response.statusCode).toBe(409);
    });

    test("should reject invalid event data", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          ...eventData,
          ticketPrice: -100
        });

      expect(response.statusCode).toBe(400);
    });

    test("should reject an event date in the past", async () => {
      const response = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          ...eventData,
          dateTime: "2020-01-01T10:00:00.000Z"
        });

      expect(response.statusCode).toBe(400);
    });
  });

  describe("GET /api/events", () => {
    test("should return upcoming events", async () => {
      await Event.create([
        eventData,
        {
          ...eventData,
          eventCode: "EVT002",
          name: "Sports Tournament",
          category: "SPORTS",
          dateTime: futureDate(20)
        }
      ]);

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.count).toBe(2);
      expect(response.body.events).toHaveLength(2);
    });

    test("should filter events by name and category", async () => {
      await Event.create([
        eventData,
        {
          ...eventData,
          eventCode: "EVT002",
          name: "Football Championship",
          category: "SPORTS"
        }
      ]);

      const response = await request(app)
        .get("/api/events?name=Music&category=CONCERT")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.count).toBe(1);
      expect(response.body.events[0].name).toBe("Music Festival");
    });

    test("should filter events by price range", async () => {
      await Event.create([
        eventData,
        {
          ...eventData,
          eventCode: "EVT002",
          name: "Premium Concert",
          ticketPrice: 5000
        }
      ]);

      const response = await request(app)
        .get("/api/events?minPrice=500&maxPrice=1500")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.count).toBe(1);
      expect(response.body.events[0].ticketPrice).toBe(1000);
    });

    test("should reject an invalid category filter", async () => {
      const response = await request(app)
        .get("/api/events?category=INVALID")
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(400);
    });
  });

  describe("PUT /api/events/:id", () => {
    test("should update an event as ADMIN", async () => {
      const event = await Event.create(eventData);

      const response = await request(app)
        .put(`/api/events/${event._id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated Music Festival"
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.event.name).toBe("Updated Music Festival");
    });

    test("should reject event update as USER", async () => {
      const event = await Event.create(eventData);

      const response = await request(app)
        .put(`/api/events/${event._id}`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({
          name: "Unauthorized Update"
        });

      expect(response.statusCode).toBe(403);
    });
  });

  describe("DELETE /api/events/:id", () => {
    test("should delete an event as ADMIN", async () => {
      const event = await Event.create(eventData);

      const response = await request(app)
        .delete(`/api/events/${event._id}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toBe("Event deleted successfully");

      const deletedEvent = await Event.findById(event._id);
      expect(deletedEvent).toBeNull();
    });

    test("should reject event deletion as USER", async () => {
      const event = await Event.create(eventData);

      const response = await request(app)
        .delete(`/api/events/${event._id}`)
        .set("Authorization", `Bearer ${userToken}`);

      expect(response.statusCode).toBe(403);
    });
  });
});
