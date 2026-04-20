import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { schedules } from "../../db/schema.js";

export const SCHEDULE_TYPE = {
  BOOKING: "booking",
  MAINTENANCE: "maintenance"
};

const toIso = (value) => {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return String(value);
};

const parseReasons = (value) => {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(String(value));
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
};

const mapSchedule = (record) => {
  if (!record) {
    return null;
  }

  return {
    id: Number(record.id),
    fieldId: Number(record.fieldId),
    scheduleType: record.scheduleType,
    scheduleDate: record.scheduleDate,
    startTime: record.startTime,
    endTime: record.endTime,
    userId: record.userId == null ? null : Number(record.userId),
    basePrice: record.basePrice == null ? null : Number(record.basePrice),
    depositAmount: record.depositAmount == null ? null : Number(record.depositAmount),
    status: record.status ?? null,
    resolvedAt: toIso(record.resolvedAt),
    resolvedByAdminId: record.resolvedByAdminId == null ? null : Number(record.resolvedByAdminId),
    riskScore: record.riskScore == null ? null : Number(record.riskScore),
    riskLevel: record.riskLevel ?? null,
    riskReasons: parseReasons(record.riskReasons),
    riskScoredAt: toIso(record.riskScoredAt),
    maintenanceMode: record.maintenanceMode ?? null,
    maintenanceNote: record.maintenanceNote ?? "",
    createdByAdminId: record.createdByAdminId == null ? null : Number(record.createdByAdminId),
    createdAt: toIso(record.createdAt),
    updatedAt: toIso(record.updatedAt)
  };
};

const findById = async (scheduleId) => {
  const [record] = await db.select().from(schedules).where(eq(schedules.id, scheduleId)).limit(1);
  return mapSchedule(record);
};

const listByType = async (scheduleType) => {
  const records = await db
    .select()
    .from(schedules)
    .where(eq(schedules.scheduleType, scheduleType))
    .orderBy(desc(schedules.id));

  return records.map(mapSchedule);
};

export const schedulesRepository = {
  async list() {
    const records = await db.select().from(schedules).orderBy(desc(schedules.id));
    return records.map(mapSchedule);
  },

  async listBookings() {
    return listByType(SCHEDULE_TYPE.BOOKING);
  },

  async listMaintenances() {
    return listByType(SCHEDULE_TYPE.MAINTENANCE);
  },

  async listBookingsByUser(userId) {
    const records = await db
      .select()
      .from(schedules)
      .where(and(eq(schedules.scheduleType, SCHEDULE_TYPE.BOOKING), eq(schedules.userId, userId)))
      .orderBy(desc(schedules.id));

    return records.map(mapSchedule);
  },

  async listBookingsByFieldDate(fieldId, bookingDate) {
    const records = await db
      .select()
      .from(schedules)
      .where(
        and(
          eq(schedules.scheduleType, SCHEDULE_TYPE.BOOKING),
          eq(schedules.fieldId, fieldId),
          eq(schedules.scheduleDate, bookingDate)
        )
      )
      .orderBy(desc(schedules.id));

    return records.map(mapSchedule);
  },

  async listMaintenancesByFieldDate(fieldId, date) {
    const records = await db
      .select()
      .from(schedules)
      .where(
        and(
          eq(schedules.scheduleType, SCHEDULE_TYPE.MAINTENANCE),
          eq(schedules.fieldId, fieldId),
          eq(schedules.scheduleDate, date)
        )
      )
      .orderBy(desc(schedules.id));

    return records.map(mapSchedule);
  },

  async findById(scheduleId) {
    return findById(scheduleId);
  },

  async createBooking(input) {
    const [created] = await db
      .insert(schedules)
      .values({
        fieldId: input.fieldId,
        scheduleType: SCHEDULE_TYPE.BOOKING,
        scheduleDate: input.bookingDate,
        startTime: input.startTime,
        endTime: input.endTime,
        userId: input.userId,
        basePrice: String(Number(input.basePrice)),
        depositAmount: String(Number(input.depositAmount)),
        status: input.status,
        riskScore: input.riskScore == null ? null : Number(input.riskScore).toFixed(4),
        riskLevel: input.riskLevel ?? null,
        riskReasons: JSON.stringify(input.riskReasons ?? []),
        riskScoredAt: input.riskScoredAt ? new Date(input.riskScoredAt) : null
      })
      .$returningId();

    return findById(Number(created.id));
  },

  async createMaintenance(input) {
    const [created] = await db
      .insert(schedules)
      .values({
        fieldId: input.fieldId,
        scheduleType: SCHEDULE_TYPE.MAINTENANCE,
        scheduleDate: input.date,
        startTime: input.startTime ?? "00:00",
        endTime: input.endTime ?? "23:59",
        maintenanceMode: input.mode,
        maintenanceNote: input.note ?? "",
        createdByAdminId: input.createdByAdminId
      })
      .$returningId();

    return findById(Number(created.id));
  },

  async updateBookingStatus(scheduleId, status, options = {}) {
    const nextResolvedAt = options.resolvedAt ? new Date(options.resolvedAt) : null;

    await db
      .update(schedules)
      .set({
        status,
        resolvedAt: nextResolvedAt,
        resolvedByAdminId: options.resolvedByAdminId ?? null
      })
      .where(and(eq(schedules.id, scheduleId), eq(schedules.scheduleType, SCHEDULE_TYPE.BOOKING)));

    return findById(scheduleId);
  },

  async updateBookingRisk(scheduleId, assessment) {
    await db
      .update(schedules)
      .set({
        riskScore: Number(assessment.riskScore).toFixed(4),
        riskLevel: assessment.riskLevel,
        riskReasons: JSON.stringify(assessment.riskReasons ?? []),
        riskScoredAt: assessment.riskScoredAt ? new Date(assessment.riskScoredAt) : new Date()
      })
      .where(and(eq(schedules.id, scheduleId), eq(schedules.scheduleType, SCHEDULE_TYPE.BOOKING)));

    return findById(scheduleId);
  },

  async updateMaintenance(scheduleId, input) {
    await db
      .update(schedules)
      .set({
        fieldId: input.fieldId,
        scheduleDate: input.date,
        startTime: input.startTime ?? "00:00",
        endTime: input.endTime ?? "23:59",
        maintenanceMode: input.mode,
        maintenanceNote: input.note ?? ""
      })
      .where(and(eq(schedules.id, scheduleId), eq(schedules.scheduleType, SCHEDULE_TYPE.MAINTENANCE)));

    return findById(scheduleId);
  },

  async remove(scheduleId) {
    const existing = await findById(scheduleId);
    if (!existing) {
      return false;
    }

    await db.delete(schedules).where(eq(schedules.id, scheduleId));
    return true;
  }
};
