import { toDateTime } from "../../core/utils/time-utils.js";
import {
  ACTIVE_BLOCKING_STATUSES,
  BOOKING_FORFEIT_GRACE_MINUTES,
  BOOKING_STATUS
} from "./bookings.constants.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const roundScore = (value) => Number(value.toFixed(4));

const hoursBetween = (start, end) => {
  return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
};

const toRiskLevel = (score) => {
  if (score >= 0.7) {
    return "high";
  }

  if (score >= 0.4) {
    return "medium";
  }

  return "low";
};

const getHistoryStats = (booking, userBookings) => {
  const previousBookings = userBookings.filter((item) => item.id !== booking.id);
  const completedCount = previousBookings.filter((item) => item.status === BOOKING_STATUS.COMPLETED).length;
  const forfeitedCount = previousBookings.filter((item) => item.status === BOOKING_STATUS.FORFEITED).length;
  const cancelledCount = previousBookings.filter((item) => item.status === BOOKING_STATUS.CANCELLED).length;
  const sameDayActiveCount = previousBookings.filter((item) => {
    return item.bookingDate === booking.bookingDate && ACTIVE_BLOCKING_STATUSES.has(item.status);
  }).length;

  return {
    completedCount,
    forfeitedCount,
    cancelledCount,
    sameDayActiveCount
  };
};

const getLeadHours = (booking) => {
  const createdAt = booking.createdAt ? new Date(booking.createdAt) : new Date();
  const startAt = toDateTime(booking.bookingDate, booking.startTime);
  return hoursBetween(createdAt, startAt);
};

export const bookingRiskService = {
  buildAssessment(booking, userBookings) {
    const stats = getHistoryStats(booking, userBookings);
    const reasons = [];
    let score = 0.18;

    if (stats.completedCount === 0) {
      score += 0.22;
      reasons.push({ weight: 0.22, label: "Tài khoản chưa có lịch sử hoàn tất" });
    }

    if (stats.forfeitedCount > 0) {
      const weight = Math.min(stats.forfeitedCount, 2) * 0.2;
      score += weight;
      reasons.push({ weight, label: "Có lịch sử bỏ cọc" });
    }

    if (stats.cancelledCount > 0) {
      const weight = Math.min(stats.cancelledCount, 3) * 0.1;
      score += weight;
      reasons.push({ weight, label: "Từng hủy booking" });
    }

    const leadHours = getLeadHours(booking);
    if (leadHours < 6) {
      score += 0.18;
      reasons.push({ weight: 0.18, label: "Đặt sân sát giờ" });
    } else if (leadHours < 24) {
      score += 0.08;
      reasons.push({ weight: 0.08, label: "Đặt sân trong vòng 24 giờ" });
    }

    if (stats.sameDayActiveCount > 0) {
      score += 0.12;
      reasons.push({ weight: 0.12, label: "Có booking khác cùng ngày" });
    }

    if (stats.completedCount > 0) {
      score -= Math.min(stats.completedCount, 4) * 0.05;
    }

    const riskScore = roundScore(clamp(score, 0.02, 0.98));
    const riskLevel = toRiskLevel(riskScore);
    const riskReasons = reasons
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map((item) => item.label);

    return {
      riskScore,
      riskLevel,
      riskReasons,
      riskScoredAt: new Date().toISOString()
    };
  },

  needsAttention(booking, now = new Date()) {
    if (booking.status !== BOOKING_STATUS.DEPOSITED || booking.resolvedAt) {
      return false;
    }

    const endAt = toDateTime(booking.bookingDate, booking.endTime);
    const overdueAt = new Date(endAt.getTime() + BOOKING_FORFEIT_GRACE_MINUTES * 60 * 1000);
    return overdueAt.getTime() <= now.getTime();
  },

  getAttentionType(booking, now = new Date()) {
    if (this.needsAttention(booking, now)) {
      return "overdue_unresolved";
    }

    if (booking.riskLevel === "high") {
      return "high_risk";
    }

    return null;
  }
};
