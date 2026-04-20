import { db } from "../db/index.js";
import { fields, schedules, users } from "../db/schema.js";
import { ensureDefaultAdmin } from "../modules/auth/auth.repository.js";
import { ensureDefaultFields } from "../modules/fields/fields.repository.js";

export const resetTestDatabase = async () => {
  await db.delete(schedules);
  await db.delete(fields);
  await db.delete(users);

  await ensureDefaultAdmin();
  await ensureDefaultFields();
};
