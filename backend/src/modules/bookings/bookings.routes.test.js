import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { resetTestDatabase } from "../../test/test-db.js";

const formatDate = (baseDate, dayOffset = 0) => {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + dayOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const registerAndLogin = async (app, suffix) => {
  const email = `customer-${suffix}@example.com`;
  const registerRes = await request(app).post("/api/auth/register").send({
    fullName: `Customer ${suffix}`,
    email,
    password: "Password123"
  });

  return registerRes.body.data.accessToken;
};

const loginAdmin = async (app) => {
  const loginRes = await request(app).post("/api/auth/login").send({
    email: "admin@sanphui.vn",
    password: "Admin@123456"
  });
  return loginRes.body.data.accessToken;
};

describe("bookings routes", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("creates booking with risk score and blocks duplicated slot", async () => {
    const app = createApp();
    const userTokenA = await registerAndLogin(app, "a");
    const userTokenB = await registerAndLogin(app, "b");

    const fieldsRes = await request(app).get("/api/fields");
    const fieldId = fieldsRes.body.data[0].id;
    const bookingDate = formatDate(new Date(), 15);

    const slotsRes = await request(app).get(`/api/fields/${fieldId}/slots?date=${bookingDate}`);
    const startTime = slotsRes.body.data.slots[0].startTime;

    const createRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userTokenA}`)
      .send({ fieldId, bookingDate, startTime });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe("pending_deposit");
    expect(createRes.body.data.riskScore).toBeGreaterThan(0);
    expect(["low", "medium", "high"]).toContain(createRes.body.data.riskLevel);
    expect(Array.isArray(createRes.body.data.riskReasons)).toBe(true);

    const duplicateRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userTokenB}`)
      .send({ fieldId, bookingDate, startTime });
    expect(duplicateRes.status).toBe(409);
  });

  it("blocks one user from booking overlapped time", async () => {
    const app = createApp();
    const userToken = await registerAndLogin(app, "c");

    const fieldsRes = await request(app).get("/api/fields");
    const fieldA = fieldsRes.body.data[0];
    const fieldB = fieldsRes.body.data[1];
    const bookingDate = formatDate(new Date(), 16);

    const slotsRes = await request(app).get(`/api/fields/${fieldA.id}/slots?date=${bookingDate}`);
    const startTime = slotsRes.body.data.slots[0].startTime;

    const firstBooking = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ fieldId: fieldA.id, bookingDate, startTime });
    expect(firstBooking.status).toBe(201);

    const overlapBooking = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ fieldId: fieldB.id, bookingDate, startTime });
    expect(overlapBooking.status).toBe(409);
  });

  it("confirms deposit and can cancel booking", async () => {
    const app = createApp();
    const userToken = await registerAndLogin(app, "d");
    const fieldsRes = await request(app).get("/api/fields");
    const fieldId = fieldsRes.body.data[0].id;
    const bookingDate = formatDate(new Date(), 17);

    const slotsRes = await request(app).get(`/api/fields/${fieldId}/slots?date=${bookingDate}`);
    const startTime = slotsRes.body.data.slots[0].startTime;

    const createRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ fieldId, bookingDate, startTime });
    const bookingId = createRes.body.data.id;

    const confirmDepositRes = await request(app)
      .post(`/api/bookings/${bookingId}/confirm-deposit`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(confirmDepositRes.status).toBe(200);
    expect(confirmDepositRes.body.data.status).toBe("deposited");

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe("cancelled");

    const myRes = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${userToken}`);
    expect(myRes.status).toBe(200);
    expect(myRes.body.data[0].status).toBe("cancelled");
  });

  it("blocks booking on maintenance slots", async () => {
    const app = createApp();
    const adminToken = await loginAdmin(app);
    const userToken = await registerAndLogin(app, "maintenance");
    const fieldsRes = await request(app).get("/api/fields");
    const fieldId = fieldsRes.body.data[0].id;
    const bookingDate = formatDate(new Date(), 18);

    await request(app)
      .post("/api/admin/maintenances")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fieldId,
        date: bookingDate,
        mode: "day",
        note: "Maintenance"
      });

    const slotsRes = await request(app).get(`/api/fields/${fieldId}/slots?date=${bookingDate}`);
    const startTime = slotsRes.body.data.slots[0].startTime;

    const createRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ fieldId, bookingDate, startTime });

    expect(createRes.status).toBe(409);
  });

  it("flags overdue deposited bookings and increases later risk after forfeited history", async () => {
    const app = createApp();
    const adminToken = await loginAdmin(app);
    const userToken = await registerAndLogin(app, "risk");
    const fieldsRes = await request(app).get("/api/fields");
    const fieldId = fieldsRes.body.data[0].id;

    const pastBookingDate = formatDate(new Date(), -2);
    const pastSlotsRes = await request(app).get(`/api/fields/${fieldId}/slots?date=${pastBookingDate}`);
    const pastStartTime = pastSlotsRes.body.data.slots[0].startTime;

    const pastBookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ fieldId, bookingDate: pastBookingDate, startTime: pastStartTime });
    expect(pastBookingRes.status).toBe(201);
    const overdueBookingId = pastBookingRes.body.data.id;

    const markDepositedRes = await request(app)
      .put(`/api/admin/bookings/${overdueBookingId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "deposited" });
    expect(markDepositedRes.status).toBe(200);

    const adminListRes = await request(app)
      .get("/api/admin/bookings")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminListRes.status).toBe(200);

    const overdueBooking = adminListRes.body.data.find((item) => item.id === overdueBookingId);
    expect(overdueBooking.needsAttention).toBe(true);
    expect(overdueBooking.attentionType).toBe("overdue_unresolved");

    const forfeitedRes = await request(app)
      .put(`/api/admin/bookings/${overdueBookingId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "forfeited" });
    expect(forfeitedRes.status).toBe(200);
    expect(forfeitedRes.body.data.status).toBe("forfeited");

    const futureBookingDate = formatDate(new Date(), 19);
    const futureSlotsRes = await request(app).get(`/api/fields/${fieldId}/slots?date=${futureBookingDate}`);
    const futureStartTime = futureSlotsRes.body.data.slots[0].startTime;

    const nextBookingRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ fieldId, bookingDate: futureBookingDate, startTime: futureStartTime });
    expect(nextBookingRes.status).toBe(201);

    const nextBooking = nextBookingRes.body.data;
    expect(nextBooking.riskScore).toBeGreaterThanOrEqual(0.38);
    expect(nextBooking.riskReasons).toContain("Có lịch sử bỏ cọc");
  });
});
