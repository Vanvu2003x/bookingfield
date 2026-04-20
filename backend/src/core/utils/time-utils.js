import { AppError } from "../errors/app-error.js";

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const assertValidDate = (dateStr, message = "Ngày không hợp lệ.") => {
  if (!DATE_REGEX.test(String(dateStr ?? "").trim())) {
    throw new AppError(message, 400);
  }
};

export const assertValidTime = (timeStr, message = "Giờ không hợp lệ.") => {
  if (!TIME_REGEX.test(String(timeStr ?? "").trim())) {
    throw new AppError(message, 400);
  }
};

export const parseTimeToMinutes = (timeStr) => {
  assertValidTime(timeStr);
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
};

export const formatMinutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

export const isTimeRangeOverlap = (startA, endA, startB, endB) => {
  return startA < endB && startB < endA;
};

export const toDateTime = (dateStr, timeStr) => {
  return new Date(`${dateStr}T${timeStr}:00`);
};
