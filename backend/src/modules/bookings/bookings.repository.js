import { schedulesRepository } from "../schedules/schedules.repository.js";

const toBooking = (schedule) => {
  if (!schedule) {
    return null;
  }

  return {
    id: schedule.id,
    userId: schedule.userId,
    fieldId: schedule.fieldId,
    bookingDate: schedule.scheduleDate,
    startTime: schedule.startTime,
    endTime: schedule.endTime,
    status: schedule.status,
    basePrice: schedule.basePrice == null ? null : Number(schedule.basePrice),
    depositAmount: schedule.depositAmount == null ? null : Number(schedule.depositAmount),
    resolvedAt: schedule.resolvedAt,
    resolvedByAdminId: schedule.resolvedByAdminId,
    riskScore: schedule.riskScore,
    riskLevel: schedule.riskLevel,
    riskReasons: schedule.riskReasons ?? [],
    riskScoredAt: schedule.riskScoredAt,
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt
  };
};

export const bookingsRepository = {
  async list() {
    const bookings = await schedulesRepository.listBookings();
    return bookings.map(toBooking);
  },

  async listByUser(userId) {
    const bookings = await schedulesRepository.listBookingsByUser(userId);
    return bookings.map(toBooking);
  },

  async listByFieldDate(fieldId, bookingDate) {
    const bookings = await schedulesRepository.listBookingsByFieldDate(fieldId, bookingDate);
    return bookings.map(toBooking);
  },

  async findById(bookingId) {
    const schedule = await schedulesRepository.findById(bookingId);
    if (!schedule || schedule.scheduleType !== "booking") {
      return null;
    }

    return toBooking(schedule);
  },

  async create(input) {
    const schedule = await schedulesRepository.createBooking(input);
    return toBooking(schedule);
  },

  async updateStatus(bookingId, status, options) {
    const schedule = await schedulesRepository.updateBookingStatus(bookingId, status, options);
    return toBooking(schedule);
  },

  async updateRisk(bookingId, assessment) {
    const schedule = await schedulesRepository.updateBookingRisk(bookingId, assessment);
    return toBooking(schedule);
  }
};
