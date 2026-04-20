import { mysqlTable, varchar, text, int, decimal, timestamp } from "drizzle-orm/mysql-core";
import { relations, sql } from "drizzle-orm";

// 1. USERS
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  fullName: varchar("full_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }),
  roleName: varchar("role_name", { length: 20 }).notNull().default("user"),
  provider: varchar("provider", { length: 20 }).notNull().default("password"),
  createdAt: timestamp("created_at").notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: timestamp("updated_at").notNull().default(sql`(CURRENT_TIMESTAMP)`).onUpdateNow()
});

// 2. FIELDS
export const fields = mysqlTable("fields", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  address: varchar("address", { length: 255 }),
  pricePerHour: decimal("price_per_hour", { precision: 12, scale: 0 }).notNull().default("0"),
  imageUrl: varchar("image_url", { length: 500 }).default("/images/pitch-01.jpg"),
  openTime: varchar("open_time", { length: 5 }).notNull().default("06:00"),
  closeTime: varchar("close_time", { length: 5 }).notNull().default("23:00"),
  slotMinutes: int("slot_minutes").notNull().default(90),
  fieldType: varchar("field_type", { length: 20 }).notNull().default("Sân 7"),
  createdAt: timestamp("created_at").notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: timestamp("updated_at").notNull().default(sql`(CURRENT_TIMESTAMP)`).onUpdateNow()
});

// 3. SCHEDULES
// - Type "booking": user booking
// - Type "maintenance": maintenance schedule
export const schedules = mysqlTable("schedules", {
  id: int("id").autoincrement().primaryKey(),
  fieldId: int("field_id").notNull().references(() => fields.id, { onDelete: "cascade" }),
  scheduleType: varchar("schedule_type", { length: 20 }).notNull(), // "booking" | "maintenance"
  scheduleDate: varchar("schedule_date", { length: 10 }).notNull(), // "2026-04-20"
  startTime: varchar("start_time", { length: 5 }).notNull(), // "07:00"
  endTime: varchar("end_time", { length: 5 }).notNull(), // "08:30"

  // Booking only
  userId: int("user_id").references(() => users.id, { onDelete: "set null" }),
  basePrice: decimal("base_price", { precision: 12, scale: 0 }),
  depositAmount: decimal("deposit_amount", { precision: 12, scale: 0 }),
  status: varchar("status", { length: 30 }), // pending_deposit|deposited|completed|cancelled|forfeited
  resolvedAt: timestamp("resolved_at"),
  resolvedByAdminId: int("resolved_by_admin_id").references(() => users.id, { onDelete: "set null" }),
  riskScore: decimal("risk_score", { precision: 5, scale: 4 }),
  riskLevel: varchar("risk_level", { length: 10 }),
  riskReasons: text("risk_reasons"),
  riskScoredAt: timestamp("risk_scored_at"),

  // Maintenance only
  maintenanceMode: varchar("maintenance_mode", { length: 20 }), // "day" | "time_range"
  maintenanceNote: text("maintenance_note"),
  createdByAdminId: int("created_by_admin_id").references(() => users.id, { onDelete: "set null" }),

  // Common
  createdAt: timestamp("created_at").notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: timestamp("updated_at").notNull().default(sql`(CURRENT_TIMESTAMP)`).onUpdateNow()
});

// RELATIONS
export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(schedules, { relationName: "userBookings" }),
  resolvedBookings: many(schedules, { relationName: "resolvedBookings" }),
  createdMaints: many(schedules, { relationName: "adminMaints" })
}));

export const fieldsRelations = relations(fields, ({ many }) => ({
  schedules: many(schedules)
}));

export const schedulesRelations = relations(schedules, ({ one }) => ({
  field: one(fields, { fields: [schedules.fieldId], references: [fields.id], relationName: "fieldsRelation" }),
  user: one(users, { fields: [schedules.userId], references: [users.id], relationName: "userBookings" }),
  resolvedByAdmin: one(users, {
    fields: [schedules.resolvedByAdminId],
    references: [users.id],
    relationName: "resolvedBookings"
  }),
  createdByAdmin: one(users, {
    fields: [schedules.createdByAdminId],
    references: [users.id],
    relationName: "adminMaints"
  })
}));
