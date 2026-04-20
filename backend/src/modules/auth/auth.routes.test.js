import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { resetTestDatabase } from "../../test/test-db.js";

describe("auth routes", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("registers, logs in, updates profile, reads profile and changes password", async () => {
    const app = createApp();
    const seed = Date.now();
    const email = `user${seed}@example.com`;
    const password = "Password123";
    const newPassword = "Password456";

    const registerRes = await request(app).post("/api/auth/register").send({
      fullName: "Test User",
      email,
      password
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.data.accessToken).toBeTruthy();

    const loginRes = await request(app).post("/api/auth/login").send({
      email,
      password
    });

    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.accessToken;
    expect(token).toBeTruthy();

    const meRes = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(email);

    const profileRes = await request(app)
      .put("/api/auth/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({ fullName: "Test User Updated" });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.fullName).toBe("Test User Updated");

    const changeRes = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({
        currentPassword: password,
        newPassword
      });

    expect(changeRes.status).toBe(200);

    const reloginRes = await request(app).post("/api/auth/login").send({
      email,
      password: newPassword
    });
    expect(reloginRes.status).toBe(200);
  });

  it("supports forgot/reset password", async () => {
    const app = createApp();
    const seed = Date.now() + 1;
    const email = `forgot${seed}@example.com`;
    const password = "Password123";

    await request(app).post("/api/auth/register").send({
      fullName: "Forgot User",
      email,
      password
    });

    const forgotRes = await request(app).post("/api/auth/forgot-password").send({ email });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.data.resetToken).toBeTruthy();

    const resetRes = await request(app).post("/api/auth/reset-password").send({
      email,
      resetToken: forgotRes.body.data.resetToken,
      newPassword: "Password789"
    });
    expect(resetRes.status).toBe(200);

    const loginRes = await request(app).post("/api/auth/login").send({
      email,
      password: "Password789"
    });
    expect(loginRes.status).toBe(200);
  });

  it("supports OAuth redirect flow", async () => {
    const app = createApp();
    const res = await request(app).get("/api/auth/oauth/google/start");
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain("https://accounts.google.com/o/oauth2/v2/auth");
    expect(res.headers.location).toContain("prompt=select_account");
  });

  it("supports mock login for local development", async () => {
    const app = createApp();
    const res = await request(app).post("/api/auth/mock-login").send({
      email: "mock@example.com",
      fullName: "Mock User",
      role: "user"
    });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.roleName).toBe("user");
  });
});
