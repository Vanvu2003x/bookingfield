import { sendSuccess } from "../../core/http/http-response.js";
import { bookingsService } from "./bookings.service.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

export const bookingsController = {
  create: asyncHandler(async (req, res) => {
    const booking = await bookingsService.createBooking({
      jwtPayload: req.auth,
      ...(req.body ?? {})
    });
    return sendSuccess(res, booking, 201);
  }),

  listMine: asyncHandler(async (req, res) => {
    const bookings = await bookingsService.listMyBookings(req.auth);
    return sendSuccess(res, bookings);
  }),

  listAdmin: asyncHandler(async (req, res) => {
    const bookings = await bookingsService.listAdminBookings({
      fieldId: req.query.fieldId,
      date: req.query.date,
      status: req.query.status
    });
    return sendSuccess(res, bookings);
  }),


  confirmDeposit: asyncHandler(async (req, res) => {
    const booking = await bookingsService.confirmDeposit(req.params.bookingId, req.auth);
    return sendSuccess(res, booking);
  }),

  cancel: asyncHandler(async (req, res) => {
    const booking = await bookingsService.cancelBooking(req.params.bookingId, req.auth);
    return sendSuccess(res, booking);
  }),

  updateAdminStatus: asyncHandler(async (req, res) => {
    const booking = await bookingsService.updateAdminStatus(req.params.bookingId, req.body.status, req.auth);
    return sendSuccess(res, booking);
  })
};
