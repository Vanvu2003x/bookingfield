import { AppError } from "../../core/errors/app-error.js";
import {
  assertValidDate,
  formatMinutesToTime,
  isTimeRangeOverlap,
  parseTimeToMinutes,
  toDateTime
} from "../../core/utils/time-utils.js";
import { fieldsService } from "../fields/fields.service.js";
import {
  ACTIVE_BLOCKING_STATUSES,
  BOOKING_STATUS,
  CANCELLABLE_STATUSES,
  RESOLVED_BOOKING_STATUSES,
  getRuntimeBookingStatus
} from "./bookings.constants.js";
import { bookingRiskService } from "./booking-risk.service.js";
import { bookingsRepository } from "./bookings.repository.js";
import { maintenancesRepository } from "../maintenances/maintenances.repository.js";

const toPublicBooking = (booking, now = new Date()) => {
  const runtimeStatus = getRuntimeBookingStatus(booking);
  const needsAttention = bookingRiskService.needsAttention(booking, now);

  return {
    id: booking.id,
    userId: booking.userId,
    fieldId: booking.fieldId,
    bookingDate: booking.bookingDate,
    startTime: booking.startTime,
    endTime: booking.endTime,
    status: runtimeStatus,
    basePrice: booking.basePrice,
    depositAmount: booking.depositAmount,
    resolvedAt: booking.resolvedAt,
    resolvedByAdminId: booking.resolvedByAdminId,
    riskScore: booking.riskScore,
    riskLevel: booking.riskLevel,
    riskReasons: booking.riskReasons ?? [],
    riskScoredAt: booking.riskScoredAt,
    needsAttention,
    attentionType: bookingRiskService.getAttentionType(booking, now),
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt
  };
};

const parseAuthUserId = (jwtPayload) => {
  const userId = Number(jwtPayload?.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError("Phiên đăng nhập không hợp lệ.", 401);
  }

  return userId;
};

const toBookingMinutesRange = (booking) => {
  return {
    start: parseTimeToMinutes(booking.startTime),
    end: parseTimeToMinutes(booking.endTime)
  };
};

const hasActiveOverlap = (bookings, startMinutes, endMinutes, ignoreBookingId = null) => {
  return bookings.some((booking) => {
    if (ignoreBookingId && booking.id === ignoreBookingId) {
      return false;
    }

    const runtimeStatus = getRuntimeBookingStatus(booking);
    if (!ACTIVE_BLOCKING_STATUSES.has(runtimeStatus)) {
      return false;
    }

    const bookingRange = toBookingMinutesRange(booking);
    return isTimeRangeOverlap(startMinutes, endMinutes, bookingRange.start, bookingRange.end);
  });
};

const hasMaintenanceOverlap = async (fieldId, bookingDate, startMinutes, endMinutes) => {
  const maintenances = await maintenancesRepository.listByFieldDate(fieldId, bookingDate);
  return maintenances.some((maintenance) => {
    if (maintenance.mode === "day") {
      return true;
    }

    const maintenanceStart = parseTimeToMinutes(maintenance.startTime);
    const maintenanceEnd = parseTimeToMinutes(maintenance.endTime);
    return isTimeRangeOverlap(startMinutes, endMinutes, maintenanceStart, maintenanceEnd);
  });
};

const ensureCanTransition = (booking, expectedStatus) => {
  const runtimeStatus = getRuntimeBookingStatus(booking);
  if (runtimeStatus !== expectedStatus) {
    throw new AppError("Trạng thái booking không hợp lệ cho thao tác này.", 400);
  }
};

const resolveSlotRange = (field, bookingDate, startTime) => {
  assertValidDate(bookingDate);

  const openMinutes = parseTimeToMinutes(field.openTime);
  const closeMinutes = parseTimeToMinutes(field.closeTime);
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = startMinutes + field.slotMinutes;

  if (startMinutes < openMinutes || endMinutes > closeMinutes) {
    throw new AppError("Khung giờ đặt sân nằm ngoài giờ hoạt động.", 400);
  }

  if ((startMinutes - openMinutes) % field.slotMinutes !== 0) {
    throw new AppError("Khung giờ bắt đầu không hợp lệ theo cấu hình sân.", 400);
  }

  return {
    startMinutes,
    endMinutes,
    endTime: formatMinutesToTime(endMinutes)
  };
};

const findBookingOrThrow = async (bookingId) => {
  const parsedId = Number(bookingId);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new AppError("Mã booking không hợp lệ.", 400);
  }

  const booking = await bookingsRepository.findById(parsedId);
  if (!booking) {
    throw new AppError("Không tìm thấy booking.", 404);
  }

  return booking;
};

const ensureOwner = (booking, jwtPayload) => {
  const userId = parseAuthUserId(jwtPayload);
  const isAdmin = jwtPayload.roleName === "admin";
  if (booking.userId !== userId && !isAdmin) {
    throw new AppError("Bạn không có quyền thao tác booking này.", 403);
  }
};

const ensureNotEnded = (booking) => {
  const now = new Date();
  const endAt = toDateTime(booking.bookingDate, booking.endTime);
  if (endAt.getTime() <= now.getTime()) {
    throw new AppError("Booking đã kết thúc, không thể thao tác.", 400);
  }
};

const needsRiskPersistence = (booking, assessment) => {
  return (
    booking.riskScore !== assessment.riskScore ||
    booking.riskLevel !== assessment.riskLevel ||
    JSON.stringify(booking.riskReasons ?? []) !== JSON.stringify(assessment.riskReasons ?? [])
  );
};

const refreshRiskAssessments = async (bookings) => {
  const bookingsByUser = new Map();
  for (const booking of bookings) {
    if (!booking.userId) {
      continue;
    }

    const userBookings = bookingsByUser.get(booking.userId) ?? [];
    userBookings.push(booking);
    bookingsByUser.set(booking.userId, userBookings);
  }

  const refreshed = [];

  for (const booking of bookings) {
    if (!booking.userId) {
      refreshed.push(booking);
      continue;
    }

    const assessment = bookingRiskService.buildAssessment(booking, bookingsByUser.get(booking.userId) ?? [booking]);
    if (!needsRiskPersistence(booking, assessment)) {
      refreshed.push({
        ...booking,
        ...assessment
      });
      continue;
    }

    const updated = await bookingsRepository.updateRisk(booking.id, assessment);
    refreshed.push(updated ?? { ...booking, ...assessment });
  }

  return refreshed;
};

const buildAdminStatusUpdate = (status, adminId) => {
  if (RESOLVED_BOOKING_STATUSES.has(status)) {
    return {
      resolvedAt: new Date().toISOString(),
      resolvedByAdminId: adminId
    };
  }

  return {
    resolvedAt: null,
    resolvedByAdminId: null
  };
};

export const bookingsService = {
  async createBooking({ jwtPayload, fieldId, bookingDate, startTime }) {
    const userId = parseAuthUserId(jwtPayload);
    const field = await fieldsService.getFieldOrThrow(fieldId);
    const { startMinutes, endMinutes, endTime } = resolveSlotRange(field, bookingDate, startTime);

    if (await hasMaintenanceOverlap(field.id, bookingDate, startMinutes, endMinutes)) {
      throw new AppError("Khung giờ này đang bảo trì.", 409);
    }

    const fieldBookings = await bookingsRepository.listByFieldDate(field.id, bookingDate);
    if (hasActiveOverlap(fieldBookings, startMinutes, endMinutes)) {
      throw new AppError("Khung giờ này đã có người đặt.", 409);
    }

    const userBookings = (await bookingsRepository.listByUser(userId)).filter((booking) => booking.bookingDate === bookingDate);
    if (hasActiveOverlap(userBookings, startMinutes, endMinutes)) {
      throw new AppError("Bạn đã có booking trùng giờ.", 409);
    }

    const basePrice = Math.round((field.pricePerHour * field.slotMinutes) / 60);
    const depositAmount = Math.round(basePrice * 0.3);

    const createdBooking = await bookingsRepository.create({
      userId,
      fieldId: field.id,
      bookingDate,
      startTime,
      endTime,
      status: BOOKING_STATUS.PENDING_DEPOSIT,
      basePrice,
      depositAmount
    });

    const refreshedBookings = await bookingsRepository.listByUser(userId);
    const assessment = bookingRiskService.buildAssessment(createdBooking, refreshedBookings);
    const scoredBooking = await bookingsRepository.updateRisk(createdBooking.id, assessment);

    return toPublicBooking(scoredBooking ?? { ...createdBooking, ...assessment });
  },

  async listMyBookings(jwtPayload) {
    const userId = parseAuthUserId(jwtPayload);
    const bookings = await bookingsRepository.listByUser(userId);
    return bookings.map((booking) => toPublicBooking(booking));
  },

  async listAdminBookings({ fieldId, date, status }) {
    let bookings = await bookingsRepository.list();
    bookings = await refreshRiskAssessments(bookings);

    if (fieldId) {
      const parsedFieldId = Number(fieldId);
      if (Number.isInteger(parsedFieldId) && parsedFieldId > 0) {
        bookings = bookings.filter((booking) => booking.fieldId === parsedFieldId);
      }
    }

    if (date) {
      assertValidDate(date);
      bookings = bookings.filter((booking) => booking.bookingDate === date);
    }

    const normalized = bookings.map((booking) => toPublicBooking(booking));
    if (status) {
      return normalized.filter((booking) => booking.status === status);
    }

    return normalized;
  },

  async confirmDeposit(bookingId, jwtPayload) {
    const booking = await findBookingOrThrow(bookingId);
    ensureOwner(booking, jwtPayload);
    ensureNotEnded(booking);
    ensureCanTransition(booking, BOOKING_STATUS.PENDING_DEPOSIT);
    const updated = await bookingsRepository.updateStatus(booking.id, BOOKING_STATUS.DEPOSITED, {
      resolvedAt: null,
      resolvedByAdminId: null
    });
    return toPublicBooking(updated);
  },

  async cancelBooking(bookingId, jwtPayload) {
    const booking = await findBookingOrThrow(bookingId);
    ensureOwner(booking, jwtPayload);

    const runtimeStatus = getRuntimeBookingStatus(booking);
    if (!CANCELLABLE_STATUSES.has(runtimeStatus)) {
      throw new AppError("Không thể hủy booking ở trạng thái hiện tại.", 400);
    }

    ensureNotEnded(booking);

    const updated = await bookingsRepository.updateStatus(booking.id, BOOKING_STATUS.CANCELLED, {
      resolvedAt: null,
      resolvedByAdminId: null
    });
    return toPublicBooking(updated);
  },

  async updateAdminStatus(bookingId, status, jwtPayload) {
    if (jwtPayload?.roleName !== "admin") {
      throw new AppError("Bạn không có quyền thực hiện thao tác này.", 403);
    }

    const booking = await findBookingOrThrow(bookingId);

    const validStatuses = Object.values(BOOKING_STATUS);
    if (!validStatuses.includes(status)) {
      throw new AppError("Trạng thái không hợp lệ.", 400);
    }

    const adminId = parseAuthUserId(jwtPayload);
    const updated = await bookingsRepository.updateStatus(booking.id, status, buildAdminStatusUpdate(status, adminId));
    return toPublicBooking(updated);
  }
};
