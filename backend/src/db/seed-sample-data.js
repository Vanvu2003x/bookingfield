import bcrypt from "bcryptjs";
import { and, eq, inArray, like, or } from "drizzle-orm";
import { db, pool } from "./index.js";
import { schedules, users } from "./schema.js";
import { ensureDefaultAdmin } from "../modules/auth/auth.repository.js";
import { ensureDefaultFields, fieldsRepository } from "../modules/fields/fields.repository.js";
import { bookingRiskService } from "../modules/bookings/booking-risk.service.js";
import { BOOKING_STATUS } from "../modules/bookings/bookings.constants.js";
import { toDateTime } from "../core/utils/time-utils.js";

const SAMPLE_PASSWORD = "Password123";
const SAMPLE_DOMAIN = "@demo.local";
const SEED_NOTE_PREFIX = "[SEED]";

const sampleUsers = [
  { key: "stable1", fullName: "Nguyen Van On Dinh 1", email: `seed.stable1${SAMPLE_DOMAIN}` },
  { key: "stable2", fullName: "Nguyen Van On Dinh 2", email: `seed.stable2${SAMPLE_DOMAIN}` },
  { key: "normal1", fullName: "Tran Thi Thuong 1", email: `seed.normal1${SAMPLE_DOMAIN}` },
  { key: "normal2", fullName: "Tran Thi Thuong 2", email: `seed.normal2${SAMPLE_DOMAIN}` },
  { key: "risky1", fullName: "Le Van Rui Ro 1", email: `seed.risky1${SAMPLE_DOMAIN}` },
  { key: "risky2", fullName: "Le Van Rui Ro 2", email: `seed.risky2${SAMPLE_DOMAIN}` },
  { key: "new1", fullName: "Pham Thi Moi 1", email: `seed.new1${SAMPLE_DOMAIN}` },
  { key: "new2", fullName: "Pham Thi Moi 2", email: `seed.new2${SAMPLE_DOMAIN}` }
];

const bookingMeta = [
  { userKey: "stable1", fieldIndex: 0, dayOffset: -30, startTime: "18:00", status: BOOKING_STATUS.COMPLETED, leadHours: 72 },
  { userKey: "stable1", fieldIndex: 1, dayOffset: -22, startTime: "19:30", status: BOOKING_STATUS.COMPLETED, leadHours: 48 },
  { userKey: "stable1", fieldIndex: 0, dayOffset: -14, startTime: "18:00", status: BOOKING_STATUS.COMPLETED, leadHours: 36 },
  { userKey: "stable1", fieldIndex: 1, dayOffset: 3, startTime: "18:00", status: BOOKING_STATUS.DEPOSITED, leadHours: 72 },

  { userKey: "stable2", fieldIndex: 1, dayOffset: -28, startTime: "18:00", status: BOOKING_STATUS.COMPLETED, leadHours: 60 },
  { userKey: "stable2", fieldIndex: 0, dayOffset: -21, startTime: "19:30", status: BOOKING_STATUS.COMPLETED, leadHours: 48 },
  { userKey: "stable2", fieldIndex: 1, dayOffset: -15, startTime: "18:00", status: BOOKING_STATUS.COMPLETED, leadHours: 36 },
  { userKey: "stable2", fieldIndex: 0, dayOffset: -8, startTime: "19:30", status: BOOKING_STATUS.COMPLETED, leadHours: 24 },
  { userKey: "stable2", fieldIndex: 0, dayOffset: 5, startTime: "18:00", status: BOOKING_STATUS.PENDING_DEPOSIT, leadHours: 96 },

  { userKey: "normal1", fieldIndex: 0, dayOffset: -20, startTime: "16:30", status: BOOKING_STATUS.COMPLETED, leadHours: 48 },
  { userKey: "normal1", fieldIndex: 1, dayOffset: -12, startTime: "18:00", status: BOOKING_STATUS.CANCELLED, leadHours: 24 },
  { userKey: "normal1", fieldIndex: 0, dayOffset: -5, startTime: "19:30", status: BOOKING_STATUS.CANCELLED, leadHours: 6 },
  { userKey: "normal1", fieldIndex: 1, dayOffset: 2, startTime: "18:00", status: BOOKING_STATUS.PENDING_DEPOSIT, leadHours: 12 },

  { userKey: "normal2", fieldIndex: 1, dayOffset: -26, startTime: "16:30", status: BOOKING_STATUS.COMPLETED, leadHours: 48 },
  { userKey: "normal2", fieldIndex: 0, dayOffset: -18, startTime: "18:00", status: BOOKING_STATUS.COMPLETED, leadHours: 36 },
  { userKey: "normal2", fieldIndex: 0, dayOffset: 4, startTime: "18:00", status: BOOKING_STATUS.DEPOSITED, leadHours: 20 },
  { userKey: "normal2", fieldIndex: 1, dayOffset: 4, startTime: "19:30", status: BOOKING_STATUS.PENDING_DEPOSIT, leadHours: 10 },

  { userKey: "risky1", fieldIndex: 0, dayOffset: -24, startTime: "18:00", status: BOOKING_STATUS.FORFEITED, leadHours: 8 },
  { userKey: "risky1", fieldIndex: 1, dayOffset: -16, startTime: "19:30", status: BOOKING_STATUS.FORFEITED, leadHours: 4 },
  { userKey: "risky1", fieldIndex: 0, dayOffset: -10, startTime: "18:00", status: BOOKING_STATUS.CANCELLED, leadHours: 5 },
  { userKey: "risky1", fieldIndex: 1, dayOffset: -2, startTime: "18:00", status: BOOKING_STATUS.DEPOSITED, leadHours: 3 },
  { userKey: "risky1", fieldIndex: 0, dayOffset: 1, startTime: "18:00", status: BOOKING_STATUS.PENDING_DEPOSIT, leadHours: 4 },
  { userKey: "risky1", fieldIndex: 1, dayOffset: 1, startTime: "19:30", status: BOOKING_STATUS.DEPOSITED, leadHours: 3 },

  { userKey: "risky2", fieldIndex: 1, dayOffset: -18, startTime: "18:00", status: BOOKING_STATUS.FORFEITED, leadHours: 5 },
  { userKey: "risky2", fieldIndex: 0, dayOffset: -11, startTime: "16:30", status: BOOKING_STATUS.CANCELLED, leadHours: 8 },
  { userKey: "risky2", fieldIndex: 1, dayOffset: -7, startTime: "19:30", status: BOOKING_STATUS.CANCELLED, leadHours: 6 },
  { userKey: "risky2", fieldIndex: 0, dayOffset: 2, startTime: "18:00", status: BOOKING_STATUS.PENDING_DEPOSIT, leadHours: 4 },
  { userKey: "risky2", fieldIndex: 1, dayOffset: 2, startTime: "19:30", status: BOOKING_STATUS.PENDING_DEPOSIT, leadHours: 3 },

  { userKey: "new1", fieldIndex: 0, dayOffset: 1, startTime: "19:30", status: BOOKING_STATUS.PENDING_DEPOSIT, leadHours: 4 },
  { userKey: "new2", fieldIndex: 1, dayOffset: 1, startTime: "18:00", status: BOOKING_STATUS.DEPOSITED, leadHours: 5 }
];

const maintenanceMeta = [
  { fieldIndex: 0, dayOffset: 7, mode: "day", note: `${SEED_NOTE_PREFIX} Bao tri mat co` },
  { fieldIndex: 1, dayOffset: 8, mode: "time_range", startTime: "18:00", endTime: "19:30", note: `${SEED_NOTE_PREFIX} Kiem tra den` },
  { fieldIndex: 0, dayOffset: 12, mode: "time_range", startTime: "16:30", endTime: "18:00", note: `${SEED_NOTE_PREFIX} Ve sinh san` }
];

const addDays = (baseDate, days) => {
  const next = new Date(baseDate);
  next.setDate(next.getDate() + days);
  return next;
};

const addHours = (date, hours) => {
  const next = new Date(date);
  next.setTime(next.getTime() + hours * 60 * 60 * 1000);
  return next;
};

const toDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addMinutes = (time, minutesToAdd) => {
  const [hours, minutes] = time.split(":").map(Number);
  const total = hours * 60 + minutes + minutesToAdd;
  const nextHours = Math.floor(total / 60);
  const nextMinutes = total % 60;
  return `${String(nextHours).padStart(2, "0")}:${String(nextMinutes).padStart(2, "0")}`;
};

const buildBookingRow = ({ userId, field, adminId, dayOffset, startTime, status, leadHours }) => {
  const bookingDateValue = addDays(new Date(), dayOffset);
  const bookingDate = toDateString(bookingDateValue);
  const endTime = addMinutes(startTime, field.slotMinutes);
  const startAt = toDateTime(bookingDate, startTime);
  const createdAt = addHours(startAt, -leadHours);
  const updatedAt = status === BOOKING_STATUS.PENDING_DEPOSIT || status === BOOKING_STATUS.DEPOSITED
    ? createdAt
    : addHours(startAt, 3);
  const basePrice = Math.round((field.pricePerHour * field.slotMinutes) / 60);
  const depositAmount = Math.round(basePrice * 0.3);
  const resolvedStatuses = new Set([BOOKING_STATUS.COMPLETED, BOOKING_STATUS.FORFEITED]);
  const resolvedAt = resolvedStatuses.has(status) ? addHours(startAt, 2) : null;

  return {
    fieldId: field.id,
    scheduleType: "booking",
    scheduleDate: bookingDate,
    startTime,
    endTime,
    userId,
    basePrice: String(basePrice),
    depositAmount: String(depositAmount),
    status,
    resolvedAt,
    resolvedByAdminId: resolvedAt ? adminId : null,
    riskScore: null,
    riskLevel: null,
    riskReasons: JSON.stringify([]),
    riskScoredAt: null,
    maintenanceMode: null,
    maintenanceNote: null,
    createdByAdminId: null,
    createdAt,
    updatedAt
  };
};

const cleanupSampleData = async () => {
  const sampleUserRows = await db.select({ id: users.id }).from(users).where(like(users.email, `%${SAMPLE_DOMAIN}`));
  const sampleUserIds = sampleUserRows.map((row) => Number(row.id));

  const scheduleConditions = [like(schedules.maintenanceNote, `${SEED_NOTE_PREFIX}%`)];
  if (sampleUserIds.length > 0) {
    scheduleConditions.push(inArray(schedules.userId, sampleUserIds));
  }

  await db.delete(schedules).where(scheduleConditions.length === 1 ? scheduleConditions[0] : or(...scheduleConditions));

  if (sampleUserIds.length > 0) {
    await db.delete(users).where(inArray(users.id, sampleUserIds));
  }
};

const groupByUser = (records) => {
  const grouped = new Map();
  for (const record of records) {
    const items = grouped.get(record.userId) ?? [];
    items.push(record);
    grouped.set(record.userId, items);
  }
  return grouped;
};

try {
  await ensureDefaultAdmin();
  await ensureDefaultFields();

  const adminRows = await db.select().from(users).where(eq(users.roleName, "admin")).limit(1);
  const adminId = Number(adminRows[0]?.id);
  if (!adminId) {
    throw new Error("Cannot find admin account for seeding.");
  }

  await cleanupSampleData();

  const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);

  await db.insert(users).values(
    sampleUsers.map((user) => ({
      fullName: user.fullName,
      email: user.email,
      passwordHash,
      roleName: "user",
      provider: "password"
    }))
  );

  const createdUsers = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(like(users.email, `%${SAMPLE_DOMAIN}`));

  const userIdByEmail = new Map(createdUsers.map((row) => [row.email, Number(row.id)]));
  const userIdByKey = new Map(sampleUsers.map((user) => [user.key, userIdByEmail.get(user.email)]));

  const availableFields = await fieldsRepository.list();
  if (availableFields.length < 2) {
    throw new Error("Need at least 2 fields to seed sample bookings.");
  }

  const bookingRows = bookingMeta.map((meta) =>
    buildBookingRow({
      userId: Number(userIdByKey.get(meta.userKey)),
      field: availableFields[meta.fieldIndex % availableFields.length],
      adminId,
      dayOffset: meta.dayOffset,
      startTime: meta.startTime,
      status: meta.status,
      leadHours: meta.leadHours
    })
  );

  const insertedBookingIds = await db.insert(schedules).values(bookingRows).$returningId();
  const bookingIdNumbers = insertedBookingIds.map((row) => Number(row.id));

  const maintenanceRows = maintenanceMeta.map((meta) => ({
    fieldId: availableFields[meta.fieldIndex % availableFields.length].id,
    scheduleType: "maintenance",
    scheduleDate: toDateString(addDays(new Date(), meta.dayOffset)),
    startTime: meta.startTime ?? "00:00",
    endTime: meta.endTime ?? "23:59",
    userId: null,
    basePrice: null,
    depositAmount: null,
    status: null,
    resolvedAt: null,
    resolvedByAdminId: null,
    riskScore: null,
    riskLevel: null,
    riskReasons: null,
    riskScoredAt: null,
    maintenanceMode: meta.mode,
    maintenanceNote: meta.note,
    createdByAdminId: adminId
  }));

  await db.insert(schedules).values(maintenanceRows);

  const insertedBookings = await db
    .select()
    .from(schedules)
    .where(and(inArray(schedules.id, bookingIdNumbers), eq(schedules.scheduleType, "booking")));

  const mappedBookings = insertedBookings.map((record) => ({
    id: Number(record.id),
    userId: Number(record.userId),
    fieldId: Number(record.fieldId),
    bookingDate: record.scheduleDate,
    scheduleDate: record.scheduleDate,
    startTime: record.startTime,
    endTime: record.endTime,
    status: record.status,
    basePrice: record.basePrice == null ? null : Number(record.basePrice),
    depositAmount: record.depositAmount == null ? null : Number(record.depositAmount),
    resolvedAt: record.resolvedAt ? new Date(record.resolvedAt).toISOString() : null,
    resolvedByAdminId: record.resolvedByAdminId == null ? null : Number(record.resolvedByAdminId),
    riskScore: record.riskScore == null ? null : Number(record.riskScore),
    riskLevel: record.riskLevel ?? null,
    riskReasons: [],
    riskScoredAt: record.riskScoredAt ? new Date(record.riskScoredAt).toISOString() : null,
    createdAt: new Date(record.createdAt).toISOString(),
    updatedAt: new Date(record.updatedAt).toISOString()
  }));

  const bookingsByUser = groupByUser(mappedBookings);

  for (const booking of mappedBookings) {
    const assessment = bookingRiskService.buildAssessment(booking, bookingsByUser.get(booking.userId) ?? [booking]);
    await db
      .update(schedules)
      .set({
        riskScore: Number(assessment.riskScore).toFixed(4),
        riskLevel: assessment.riskLevel,
        riskReasons: JSON.stringify(assessment.riskReasons),
        riskScoredAt: new Date(assessment.riskScoredAt)
      })
      .where(eq(schedules.id, booking.id));
  }

  const seededBookings = await db
    .select()
    .from(schedules)
    .where(and(inArray(schedules.id, bookingIdNumbers), eq(schedules.scheduleType, "booking")));

  const summary = {
    sampleUsers: sampleUsers.length,
    samplePassword: SAMPLE_PASSWORD,
    bookings: seededBookings.length,
    maintenances: maintenanceRows.length,
    statusBreakdown: {
      pendingDeposit: seededBookings.filter((item) => item.status === BOOKING_STATUS.PENDING_DEPOSIT).length,
      deposited: seededBookings.filter((item) => item.status === BOOKING_STATUS.DEPOSITED).length,
      completed: seededBookings.filter((item) => item.status === BOOKING_STATUS.COMPLETED).length,
      cancelled: seededBookings.filter((item) => item.status === BOOKING_STATUS.CANCELLED).length,
      forfeited: seededBookings.filter((item) => item.status === BOOKING_STATUS.FORFEITED).length
    },
    riskBreakdown: {
      low: seededBookings.filter((item) => item.riskLevel === "low").length,
      medium: seededBookings.filter((item) => item.riskLevel === "medium").length,
      high: seededBookings.filter((item) => item.riskLevel === "high").length
    },
    overdueUnresolved: seededBookings.filter((item) => {
      if (item.status !== BOOKING_STATUS.DEPOSITED || item.resolvedAt) {
        return false;
      }
      const endAt = toDateTime(item.scheduleDate, item.endTime);
      return endAt.getTime() + 60 * 60 * 1000 <= Date.now();
    }).length
  };

  console.log(JSON.stringify(summary, null, 2));
} finally {
  await pool.end();
}
