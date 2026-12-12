
process.env.JWT_SECRET = "test-jwt-secret-for-automated-tests";

const mongoose = require("mongoose");
const os = require("os");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

let mongoServer;

jest.setTimeout(120000);

beforeAll(async () => {
  mongoServer = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      storageEngine: "wiredTiger"
    }
  });

  await mongoose.connect(mongoServer.getUri(), {
    runtimeAdapters: {
      os: os
    }
  });
}, 120000);

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }

  if (mongoServer) {
    await mongoServer.stop();
  }
}, 120000);
