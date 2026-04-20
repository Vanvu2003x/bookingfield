import { AppError } from "../../core/errors/app-error.js";
import { parseTimeToMinutes } from "../../core/utils/time-utils.js";
import { fieldsRepository } from "./fields.repository.js";

const toPublicField = (field) => {
  return {
    id: field.id,
    name: field.name,
    description: field.description,
    address: field.address,
    pricePerHour: field.pricePerHour,
    imageUrl: field.imageUrl,
    openTime: field.openTime,
    closeTime: field.closeTime,
    slotMinutes: field.slotMinutes,
    fieldType: field.fieldType
  };
};

const validateFieldInput = (input) => {
  const name = String(input.name ?? "").trim();
  const description = String(input.description ?? "").trim();
  const address = String(input.address ?? "").trim();
  const imageUrl = String(input.imageUrl ?? "").trim();
  const openTime = String(input.openTime ?? "").trim();
  const closeTime = String(input.closeTime ?? "").trim();
  const slotMinutes = Number(input.slotMinutes);
  const pricePerHour = Number(input.pricePerHour);

  if (name.length < 2) {
    throw new AppError("Tên sân phải có ít nhất 2 ký tự.", 400);
  }

  if (description.length < 10) {
    throw new AppError("Mô tả sân phải có ít nhất 10 ký tự.", 400);
  }

  if (address.length < 5) {
    throw new AppError("Địa chỉ sân không hợp lệ.", 400);
  }

  if (!Number.isFinite(pricePerHour) || pricePerHour <= 0) {
    throw new AppError("Giá thuê theo giờ phải lớn hơn 0.", 400);
  }

  if (!Number.isInteger(slotMinutes) || slotMinutes <= 0) {
    throw new AppError("Thời gian một ca phải là số phút hợp lệ.", 400);
  }

  const openMinutes = parseTimeToMinutes(openTime);
  const closeMinutes = parseTimeToMinutes(closeTime);

  if (openMinutes >= closeMinutes) {
    throw new AppError("Giờ mở cửa phải sớm hơn giờ đóng cửa.", 400);
  }

  if (closeMinutes - openMinutes < slotMinutes) {
    throw new AppError("Giờ hoạt động không đủ để tạo một ca.", 400);
  }

  return {
    name,
    description,
    address,
    imageUrl,
    pricePerHour,
    openTime,
    closeTime,
    slotMinutes
  };
};

export const fieldsService = {
  async listFields() {
    const items = await fieldsRepository.list();
    return items.map(toPublicField);
  },

  async getFieldOrThrow(fieldId) {
    const parsedId = Number(fieldId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new AppError("Mã sân không hợp lệ.", 400);
    }

    const field = await fieldsRepository.findById(parsedId);
    if (!field) {
      throw new AppError("Không tìm thấy sân.", 404);
    }

    return field;
  },

  async createField(payload) {
    const input = validateFieldInput(payload ?? {});
    const field = await fieldsRepository.create(input);
    return toPublicField(field);
  },

  async updateField(fieldId, payload) {
    const parsedId = Number(fieldId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new AppError("Mã sân không hợp lệ.", 400);
    }

    const input = validateFieldInput(payload ?? {});
    const updated = await fieldsRepository.update(parsedId, input);
    if (!updated) {
      throw new AppError("Không tìm thấy sân cần cập nhật.", 404);
    }

    return toPublicField(updated);
  },

  async deleteField(fieldId) {
    const parsedId = Number(fieldId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      throw new AppError("Mã sân không hợp lệ.", 400);
    }

    const removed = await fieldsRepository.remove(parsedId);
    if (!removed) {
      throw new AppError("Không tìm thấy sân cần xóa.", 404);
    }

    return {
      message: "Xóa sân thành công."
    };
  }
};
