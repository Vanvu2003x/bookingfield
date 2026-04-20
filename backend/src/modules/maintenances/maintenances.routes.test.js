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

const loginAdmin = async (app) => {
  const loginRes = await request(app).post("/api/auth/login").send({
    email: "admin@sanphui.vn",
    password: "Admin@123456"
  });

  return loginRes.body.data.accessToken;
};

const registerCustomer = async (app, suffix) => {
  const registerRes = await request(app).post("/api/auth/register").send({
    fullName: `Customer ${suffix}`,
    email: `maintenance-${suffix}@example.com`,
    password: "Password123"
  });
  return registerRes.body.data.accessToken;
};

describe("maintenances routes", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("blocks maintenance creation when it conflicts with an active booking", async () => {
    const app = createApp();
    const adminToken = await loginAdmin(app);
    const customerToken = await registerCustomer(app, "a");
    const fieldsRes = await request(app).get("/api/fields");
    const fieldId = fieldsRes.body.data[0].id;
    const bookingDate = formatDate(new Date(), 20);

    const slotsRes = await request(app).get(`/api/fields/${fieldId}/slots?date=${bookingDate}`);
    const startTime = slotsRes.body.data.slots[0].startTime;

    await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ fieldId, bookingDate, startTime });

    const maintenanceRes = await request(app)
      .post("/api/admin/maintenances")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fieldId,
        date: bookingDate,
        mode: "day",
        note: "Bảo trì hệ thống đèn"
      });

    expect(maintenanceRes.status).toBe(409);
    expect(maintenanceRes.body.error.message).toContain("booking");

    const slotsAfterRes = await request(app).get(`/api/fields/${fieldId}/slots?date=${bookingDate}`);
    expect(slotsAfterRes.status).toBe(200);
    expect(slotsAfterRes.body.data.slots[0].status).toBe("booked");
  });

  it("forbids non-admin from maintenance endpoints", async () => {
    const app = createApp();
    const customerToken = await registerCustomer(app, "b");
    const fieldsRes = await request(app).get("/api/fields");
    const fieldId = fieldsRes.body.data[0].id;

    const res = await request(app)
      .post("/api/admin/maintenances")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        fieldId,
        date: formatDate(new Date(), 21),
        mode: "day"
      });

    expect(res.status).toBe(403);
  });

  it("allows admin to create, list, update and delete maintenance", async () => {
    const app = createApp();
    const adminToken = await loginAdmin(app);
    const fieldsRes = await request(app).get("/api/fields");
    const fieldId = fieldsRes.body.data[0].id;
    const maintenanceDate = formatDate(new Date(), 22);

    const createRes = await request(app)
      .post("/api/admin/maintenances")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fieldId,
        date: maintenanceDate,
        mode: "time_range",
        startTime: "18:00",
        endTime: "19:30",
        note: "Bảo trì khung giờ tối"
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.maintenance.mode).toBe("time_range");
    const maintenanceId = createRes.body.data.maintenance.id;

    const listRes = await request(app)
      .get(`/api/admin/maintenances?fieldId=${fieldId}&date=${maintenanceDate}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((item) => item.id === maintenanceId)).toBe(true);

    const updateRes = await request(app)
      .put(`/api/admin/maintenances/${maintenanceId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fieldId,
        date: maintenanceDate,
        mode: "day",
        note: "Bảo trì cả ngày"
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.maintenance.mode).toBe("day");

    const deleteRes = await request(app)
      .delete(`/api/admin/maintenances/${maintenanceId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.message).toContain("Xóa lịch bảo trì");
  });
});
