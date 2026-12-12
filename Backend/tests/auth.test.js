require("./setup");
process.env.JWT_SECRET = "test-jwt-secret-for-automated-tests";
const request = require("supertest");
const app = require("../app");
describe("Authentication API", () => {
  const user = {
    name: "Test User",
    email: "testuser@example.com",
    password: "password123",
  };

  describe("POST /api/auth/register", () => {
    test("should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(user);

      expect(response.statusCode).toBe(201);
      expect(response.body.message).toBeDefined();
      expect(response.body.token).toBeDefined();
      expect(response.body.user.email).toBe(user.email);
      expect(response.body.user.role).toBe("USER");
    });

    test("should reject duplicate email", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send(user);

      expect(response.statusCode).toBe(409);
    });

    test("should reject invalid email", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Test User",
          email: "invalid-email",
          password: "password123",
        });

      expect(response.statusCode).toBe(400);
    });

    test("should reject short password", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Test User",
          email: "short@example.com",
          password: "123",
        });

      expect(response.statusCode).toBe(400);
    });
  });

  describe("POST /api/auth/login", () => {
    test("should login with valid credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: user.email,
          password: user.password,
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.token).toBeDefined();
      expect(response.body.user.email).toBe(user.email);
    });

    test("should reject incorrect password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: user.email,
          password: "wrongpassword",
        });

      expect(response.statusCode).toBe(401);
    });

    test("should reject unregistered email", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "unknown@example.com",
          password: "password123",
        });

      expect(response.statusCode).toBe(401);
    });
  });
});
