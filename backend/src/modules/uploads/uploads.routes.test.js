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
  const email = `upload-${suffix}@example.com`;
  const registerRes = await request(app).post("/api/auth/register").send({
    fullName: `Upload User ${suffix}`,
    email,
    password: "Password123"
  });

  return registerRes.body.data.accessToken;
};

describe("uploads routes", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  it("allows admin to upload an image", async () => {
    const app = createApp();
    const adminToken = await loginAdmin(app);

    const res = await request(app)
      .post("/api/uploads/image")
      .set("Authorization", `Bearer ${adminToken}`)
      .attach("image", Buffer.from("fake png content"), {
        filename: "field.png",
        contentType: "image/png"
      });

    expect(res.status).toBe(201);
    expect(res.body.data.imageUrl).toContain("/uploads/");
    expect(res.body.data.fileName).toContain(".png");
  });

  it("rejects non-admin upload and invalid mime type", async () => {
    const app = createApp();
    const userToken = await registerUser(app, Date.now());

    const forbiddenRes = await request(app)
      .post("/api/uploads/image")
      .set("Authorization", `Bearer ${userToken}`)
      .attach("image", Buffer.from("fake png content"), {
        filename: "field.png",
        contentType: "image/png"
      });
    expect(forbiddenRes.status).toBe(403);

    const adminToken = await loginAdmin(app);
    const invalidMimeRes = await request(app)
      .post("/api/uploads/image")
      .set("Authorization", `Bearer ${adminToken}`)
      .attach("image", Buffer.from("plain text"), {
        filename: "note.txt",
        contentType: "text/plain"
      });
    expect(invalidMimeRes.status).toBe(400);
  });
});
