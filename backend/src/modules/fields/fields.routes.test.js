import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { resetTestDatabase } from "../../test/test-db.js";

describe("fields routes", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("lists fields publicly", async () => {
    const app = createApp();
    const res = await request(app).get("/api/fields");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0].fieldType).toBe("Sân 7");
    expect(res.body.data[0].openTime).toBeTruthy();
    expect(res.body.data[0].slotMinutes).toBeGreaterThan(0);
  });

  it("returns slots for a field by date", async () => {
    const app = createApp();
    const listRes = await request(app).get("/api/fields");
    const fieldId = listRes.body.data[0].id;

    const slotsRes = await request(app).get(`/api/fields/${fieldId}/slots?date=2026-04-10`);
    expect(slotsRes.status).toBe(200);
    expect(slotsRes.body.data.slots.length).toBeGreaterThan(0);
    expect(slotsRes.body.data.slots[0]).toHaveProperty("status");
  });

  it("allows admin to create, update and delete fields", async () => {
    const app = createApp();

    const login = await request(app).post("/api/auth/login").send({
      email: "admin@sanphui.vn",
      password: "Admin@123456"
    });
    const adminToken = login.body.data.accessToken;

    const createRes = await request(app)
      .post("/api/fields")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Sân 7C - Demo",
        description: "Sân mới khai trương, có mái che và nước uống miễn phí.",
        address: "99 Lê Văn Việt, TP.HCM",
        pricePerHour: 390000,
        imageUrl: "/images/pitch-03.jpg",
        openTime: "06:00",
        closeTime: "22:00",
        slotMinutes: 90
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.fieldType).toBe("Sân 7");
    expect(createRes.body.data.openTime).toBe("06:00");

    const fieldId = createRes.body.data.id;

    const updateRes = await request(app)
      .put(`/api/fields/${fieldId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Sân 7C - Cập nhật",
        description: "Đã bổ sung ghế chờ và tăng chất lượng đèn sân.",
        address: "99 Lê Văn Việt, TP.HCM",
        pricePerHour: 410000,
        imageUrl: "/images/pitch-03.jpg",
        openTime: "05:30",
        closeTime: "22:30",
        slotMinutes: 60
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.name).toContain("Cập nhật");
    expect(updateRes.body.data.slotMinutes).toBe(60);

    const deleteRes = await request(app)
      .delete(`/api/fields/${fieldId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
  });

  it("forbids non-admin creating fields", async () => {
    const app = createApp();
    const unique = Date.now();
    const userEmail = `user${unique}@example.com`;

    const register = await request(app).post("/api/auth/register").send({
      fullName: "Normal User",
      email: userEmail,
      password: "Password123"
    });
    const userToken = register.body.data.accessToken;

    const createRes = await request(app)
      .post("/api/fields")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        name: "Sân 7X",
        description: "Sân nhỏ cho đội phong trào, có đèn buổi tối.",
        address: "1 Nguyễn Trãi, TP.HCM",
        pricePerHour: 350000,
        openTime: "06:00",
        closeTime: "22:00",
        slotMinutes: 90
      });

    expect(createRes.status).toBe(403);
  });
});
