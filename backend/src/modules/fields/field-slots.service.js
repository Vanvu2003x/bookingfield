import { AppError } from "../../core/errors/app-error.js";
import {
  assertValidDate,
  formatMinutesToTime,
  isTimeRangeOverlap,
  parseTimeToMinutes
} from "../../core/utils/time-utils.js";
import {
  ACTIVE_BLOCKING_STATUSES,
  getRuntimeBookingStatus
} from "../bookings/bookings.constants.js";
import { bookingsRepository } from "../bookings/bookings.repository.js";
import { maintenancesRepository } from "../maintenances/maintenances.repository.js";
import { fieldsService } from "./fields.service.js";

const isSlotInMaintenance = (maintenance, slotStart, slotEnd) => {
  if (maintenance.mode === "day") {
    return true;
  }

  const maintenanceStart = parseTimeToMinutes(maintenance.startTime);
  const maintenanceEnd = parseTimeToMinutes(maintenance.endTime);
  return isTimeRangeOverlap(slotStart, slotEnd, maintenanceStart, maintenanceEnd);
};

const isSlotBooked = (booking, slotStart, slotEnd) => {
  const runtimeStatus = getRuntimeBookingStatus(booking);
  if (!ACTIVE_BLOCKING_STATUSES.has(runtimeStatus)) {
    return false;
  }

  const bookingStart = parseTimeToMinutes(booking.startTime);
  const bookingEnd = parseTimeToMinutes(booking.endTime);
  return isTimeRangeOverlap(slotStart, slotEnd, bookingStart, bookingEnd);
};

export const fieldSlotsService = {
  async listSlots(fieldId, date) {
    const field = await fieldsService.getFieldOrThrow(fieldId);
    const bookingDate = String(date ?? "").trim();
    assertValidDate(bookingDate, "Ngày lấy lịch sân không hợp lệ.");

    const openMinutes = parseTimeToMinutes(field.openTime);
    const closeMinutes = parseTimeToMinutes(field.closeTime);
    const slotMinutes = Number(field.slotMinutes);
    if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) {
      throw new AppError("Cấu hình thời lượng ca của sân không hợp lệ.", 500);
    }

    const [bookings, maintenances] = await Promise.all([
      bookingsRepository.listByFieldDate(field.id, bookingDate),
      maintenancesRepository.listByFieldDate(field.id, bookingDate)
    ]);

    const slots = [];

    for (let start = openMinutes; start + slotMinutes <= closeMinutes; start += slotMinutes) {
      const end = start + slotMinutes;

      const hasMaintenance = maintenances.some((item) => isSlotInMaintenance(item, start, end));
      const hasBooking = bookings.some((booking) => isSlotBooked(booking, start, end));

      let status = "available";
      if (hasMaintenance) {
        status = "maintenance";
      } else if (hasBooking) {
        status = "booked";
      }

      slots.push({
        startTime: formatMinutesToTime(start),
        endTime: formatMinutesToTime(end),
        status
      });
    }

    return {
      fieldId: field.id,
      bookingDate,
      slots
    };
  }
};
