import { AppError } from "../../core/errors/app-error.js";
import {
  assertValidDate,
  assertValidTime,
  isTimeRangeOverlap,
  parseTimeToMinutes
} from "../../core/utils/time-utils.js";
import { bookingsRepository } from "../bookings/bookings.repository.js";
import { ACTIVE_BLOCKING_STATUSES, getRuntimeBookingStatus } from "../bookings/bookings.constants.js";
import { fieldsRepository } from "../fields/fields.repository.js";
import { maintenancesRepository } from "./maintenances.repository.js";

const MODE = {
  DAY: "day",
  TIME_RANGE: "time_range"
};

const toPublicMaintenance = async (item) => {
  const field = await fieldsRepository.findById(item.fieldId);
  return {
    id: item.id,
    fieldId: item.fieldId,
    fieldName: field?.name ?? "",
    date: item.date,
    mode: item.mode,
    startTime: item.startTime,
    endTime: item.endTime,
    note: item.note,
    createdByAdminId: item.createdByAdminId,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt
  };
};

const parseAdminId = (jwtPayload) => {
  const adminId = Number(jwtPayload?.sub);
  if (!Number.isInteger(adminId) || adminId <= 0) {
    throw new AppError("Phiên đăng nhập không hợp lệ.", 401);
  }

  return adminId;
};

const validatePayload = async (payload) => {
  const fieldId = Number(payload.fieldId);
  const date = String(payload.date ?? "").trim();
  const mode = String(payload.mode ?? "").trim();
  const note = String(payload.note ?? "").trim();
  const startTime = payload.startTime ? String(payload.startTime).trim() : null;
  const endTime = payload.endTime ? String(payload.endTime).trim() : null;

  if (!Number.isInteger(fieldId) || fieldId <= 0) {
    throw new AppError("Mã sân bảo trì không hợp lệ.", 400);
  }

  if (!(await fieldsRepository.findById(fieldId))) {
    throw new AppError("Không tìm thấy sân cần bảo trì.", 404);
  }

  assertValidDate(date, "Ngày bảo trì không hợp lệ.");

  if (mode !== MODE.DAY && mode !== MODE.TIME_RANGE) {
    throw new AppError("Chế độ bảo trì không hợp lệ.", 400);
  }

  if (mode === MODE.TIME_RANGE) {
    assertValidTime(startTime ?? "", "Giờ bắt đầu bảo trì không hợp lệ.");
    assertValidTime(endTime ?? "", "Giờ kết thúc bảo trì không hợp lệ.");
    if (parseTimeToMinutes(startTime) >= parseTimeToMinutes(endTime)) {
      throw new AppError("Giờ bắt đầu phải sớm hơn giờ kết thúc.", 400);
    }
  }

  return {
    fieldId,
    date,
    mode,
    note,
    startTime: mode === MODE.TIME_RANGE ? startTime : null,
    endTime: mode === MODE.TIME_RANGE ? endTime : null
  };
};

const findConflictedBookings = async (maintenanceInput) => {
  const bookings = await bookingsRepository.listByFieldDate(maintenanceInput.fieldId, maintenanceInput.date);

  return bookings
    .filter((booking) => {
      const runtimeStatus = getRuntimeBookingStatus(booking);
      if (!ACTIVE_BLOCKING_STATUSES.has(runtimeStatus)) {
        return false;
      }

      if (maintenanceInput.mode === MODE.DAY) {
        return true;
      }

      const bookingStart = parseTimeToMinutes(booking.startTime);
      const bookingEnd = parseTimeToMinutes(booking.endTime);
      const maintenanceStart = parseTimeToMinutes(maintenanceInput.startTime);
      const maintenanceEnd = parseTimeToMinutes(maintenanceInput.endTime);
      return isTimeRangeOverlap(bookingStart, bookingEnd, maintenanceStart, maintenanceEnd);
    })
    .map((booking) => ({
      id: booking.id,
      userId: booking.userId,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      status: getRuntimeBookingStatus(booking)
    }));
};

const findMaintenanceOrThrow = async (maintenanceId) => {
  const parsedId = Number(maintenanceId);
  if (!Number.isInteger(parsedId) || parsedId <= 0) {
    throw new AppError("Mã bảo trì không hợp lệ.", 400);
  }

  const item = await maintenancesRepository.findById(parsedId);
  if (!item) {
    throw new AppError("Không tìm thấy lịch bảo trì.", 404);
  }

  return item;
};

export const maintenancesService = {
  async listMaintenances({ fieldId, date }) {
    let items = await maintenancesRepository.list();

    if (fieldId) {
      const parsedFieldId = Number(fieldId);
      if (Number.isInteger(parsedFieldId) && parsedFieldId > 0) {
        items = items.filter((item) => item.fieldId === parsedFieldId);
      }
    }

    if (date) {
      assertValidDate(date, "Ngày lọc bảo trì không hợp lệ.");
      items = items.filter((item) => item.date === date);
    }

    return Promise.all(items.map(toPublicMaintenance));
  },

  async createMaintenance(payload, jwtPayload) {
    const adminId = parseAdminId(jwtPayload);
    const input = await validatePayload(payload ?? {});

    const conflictedBookings = await findConflictedBookings(input);
    if (conflictedBookings.length > 0) {
      const conflictedMsg = conflictedBookings.map((it) => `#${it.id}`).join(", ");
      throw new AppError(
        `Không thể bảo trì vì trùng ${conflictedBookings.length} lịch đặt sân (${conflictedMsg}). Vui lòng xử lý booking trước.`,
        409
      );
    }

    const item = await maintenancesRepository.create({
      ...input,
      createdByAdminId: adminId
    });

    return {
      maintenance: await toPublicMaintenance(item),
      conflictedBookings: []
    };
  },

  async updateMaintenance(maintenanceId, payload) {
    await findMaintenanceOrThrow(maintenanceId);
    const input = await validatePayload(payload ?? {});

    const conflictedBookings = await findConflictedBookings(input);
    if (conflictedBookings.length > 0) {
      const conflictedMsg = conflictedBookings.map((it) => `#${it.id}`).join(", ");
      throw new AppError(
        `Không thể cập nhật bảo trì vì trùng ${conflictedBookings.length} lịch đặt sân (${conflictedMsg}). Vui lòng xử lý booking trước.`,
        409
      );
    }

    const updated = await maintenancesRepository.update(Number(maintenanceId), input);
    return {
      maintenance: await toPublicMaintenance(updated),
      conflictedBookings: []
    };
  },

  async deleteMaintenance(maintenanceId) {
    await findMaintenanceOrThrow(maintenanceId);
    await maintenancesRepository.remove(Number(maintenanceId));
    return { message: "Xóa lịch bảo trì thành công." };
  }
};
