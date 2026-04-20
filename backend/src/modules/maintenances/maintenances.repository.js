import { schedulesRepository } from "../schedules/schedules.repository.js";

const toMaintenance = (schedule) => {
  if (!schedule) {
    return null;
  }

  return {
    id: schedule.id,
    fieldId: schedule.fieldId,
    date: schedule.scheduleDate,
    mode: schedule.maintenanceMode,
    startTime: schedule.maintenanceMode === "time_range" ? schedule.startTime : null,
    endTime: schedule.maintenanceMode === "time_range" ? schedule.endTime : null,
    note: schedule.maintenanceNote ?? "",
    createdByAdminId: schedule.createdByAdminId,
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt
  };
};

export const maintenancesRepository = {
  async list() {
    const maintenances = await schedulesRepository.listMaintenances();
    return maintenances.map(toMaintenance);
  },

  async listByFieldDate(fieldId, date) {
    const maintenances = await schedulesRepository.listMaintenancesByFieldDate(fieldId, date);
    return maintenances.map(toMaintenance);
  },

  async findById(maintenanceId) {
    const schedule = await schedulesRepository.findById(maintenanceId);
    if (!schedule || schedule.scheduleType !== "maintenance") {
      return null;
    }

    return toMaintenance(schedule);
  },

  async create(input) {
    const schedule = await schedulesRepository.createMaintenance(input);
    return toMaintenance(schedule);
  },

  async update(maintenanceId, input) {
    const schedule = await schedulesRepository.updateMaintenance(maintenanceId, input);
    return toMaintenance(schedule);
  },

  async remove(maintenanceId) {
    return schedulesRepository.remove(maintenanceId);
  }
};
