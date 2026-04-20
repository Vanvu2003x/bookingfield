import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { resetTestDatabase } from "../../test/test-db.js";

const loginAdmin = async (app) => {
  const loginRes = await request(app).post("/api/auth/login").send({
    email: "admin@sanphui.vn",
    password: "Admin@123456"
  });

  return loginRes.body.data.accessToken;
};

const registerUser = async (app, suffix) => {
  const email = `user-admin-${suffix}@example.com`;
  const registerRes = await request(app).post("/api/auth/register").send({
    fullName: `User ${suffix}`,
    email,
    password: "Password123"
  });

  return {
    token: registerRes.body.data.accessToken,
    user: registerRes.body.data.user
  };
};

describe("users routes", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("allows admin to list users, update role and delete a user", async () => {
    const app = createApp();
    const adminToken = await loginAdmin(app);
    const created = await registerUser(app, Date.now());

    const listRes = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.some((user) => user.email === created.user.email)).toBe(true);
    expect(listRes.body.data.every((user) => !("passwordHash" in user))).toBe(true);

    const updateRoleRes = await request(app)
      .put(`/api/users/${created.user.id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ roleName: "admin" });

    expect(updateRoleRes.status).toBe(200);
    expect(updateRoleRes.body.data.roleName).toBe("admin");

    const deleteRes = await request(app)
      .delete(`/api/users/${created.user.id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.message).toBe("User deleted.");
  });

  it("blocks admin from changing or deleting own account", async () => {
    const app = createApp();
    const adminToken = await loginAdmin(app);
    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${adminToken}`);
    const adminId = meRes.body.data.id;

    const selfRoleRes = await request(app)
      .put(`/api/users/${adminId}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ roleName: "user" });
    expect(selfRoleRes.status).toBe(400);

    const selfDeleteRes = await request(app)
      .delete(`/api/users/${adminId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(selfDeleteRes.status).toBe(400);
  });
});
