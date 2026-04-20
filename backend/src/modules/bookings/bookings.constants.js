export const BOOKING_STATUS = {
  PENDING_DEPOSIT: "pending_deposit",
  DEPOSITED: "deposited",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  FORFEITED: "forfeited"
};

export const ACTIVE_BLOCKING_STATUSES = new Set([
  BOOKING_STATUS.PENDING_DEPOSIT,
  BOOKING_STATUS.DEPOSITED
]);

export const CANCELLABLE_STATUSES = new Set([
  BOOKING_STATUS.PENDING_DEPOSIT,
  BOOKING_STATUS.DEPOSITED
]);

export const RESOLVED_BOOKING_STATUSES = new Set([
  BOOKING_STATUS.COMPLETED,
  BOOKING_STATUS.FORFEITED
]);

export const BOOKING_FORFEIT_GRACE_MINUTES = 60;

export const getRuntimeBookingStatus = (booking) => booking.status;
