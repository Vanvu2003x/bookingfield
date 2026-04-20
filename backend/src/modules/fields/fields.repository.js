import { asc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { fields } from "../../db/schema.js";

const DEFAULT_FIELD_TYPE = "Sân 7";

const defaultFields = [
  {
    name: "Sân 7A - Trung Tâm",
    description: "Mặt cỏ mới, hệ thống đèn LED đủ sáng cho khung giờ tối.",
    address: "123 Nguyễn Văn Linh, Quận 7, TP.HCM",
    pricePerHour: 450000,
    imageUrl: "/images/pitch-01.jpg",
    openTime: "06:00",
    closeTime: "23:00",
    slotMinutes: 90
  },
  {
    name: "Sân 7B - KDC Nam Long",
    description: "Không gian rộng rãi, có khu gửi xe và khu nghỉ cho đội bóng.",
    address: "88 Nguyễn Hữu Thọ, Nhà Bè, TP.HCM",
    pricePerHour: 420000,
    imageUrl: "/images/pitch-02.jpg",
    openTime: "06:00",
    closeTime: "22:30",
    slotMinutes: 90
  }
];

const toIso = (value) => {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return String(value);
};

const mapField = (record) => {
  if (!record) {
    return null;
  }

  return {
    id: Number(record.id),
    name: record.name,
    description: record.description ?? "",
    address: record.address ?? "",
    pricePerHour: Number(record.pricePerHour),
    imageUrl: record.imageUrl ?? "/images/pitch-01.jpg",
    openTime: record.openTime,
    closeTime: record.closeTime,
    slotMinutes: Number(record.slotMinutes),
    fieldType: record.fieldType ?? DEFAULT_FIELD_TYPE,
    createdAt: toIso(record.createdAt),
    updatedAt: toIso(record.updatedAt)
  };
};

const findById = async (fieldId) => {
  const [record] = await db.select().from(fields).where(eq(fields.id, fieldId)).limit(1);
  return mapField(record);
};

export const ensureDefaultFields = async () => {
  const existing = await db.select({ id: fields.id }).from(fields).limit(1);
  if (existing.length > 0) {
    return;
  }

  await db.insert(fields).values(
    defaultFields.map((item) => ({
      ...item,
      pricePerHour: String(item.pricePerHour),
      slotMinutes: item.slotMinutes,
      fieldType: DEFAULT_FIELD_TYPE
    }))
  );
};

export const fieldsRepository = {
  async list() {
    const records = await db.select().from(fields).orderBy(asc(fields.id));
    return records.map(mapField);
  },

  async findById(fieldId) {
    return findById(fieldId);
  },

  async create(input) {
    const [created] = await db
      .insert(fields)
      .values({
        name: input.name.trim(),
        description: input.description.trim(),
        address: input.address.trim(),
        pricePerHour: String(Number(input.pricePerHour)),
        imageUrl: input.imageUrl?.trim() || "/images/pitch-01.jpg",
        openTime: input.openTime,
        closeTime: input.closeTime,
        slotMinutes: Number(input.slotMinutes),
        fieldType: DEFAULT_FIELD_TYPE
      })
      .$returningId();

    return findById(Number(created.id));
  },

  async update(fieldId, input) {
    await db
      .update(fields)
      .set({
        name: input.name.trim(),
        description: input.description.trim(),
        address: input.address.trim(),
        pricePerHour: String(Number(input.pricePerHour)),
        imageUrl: input.imageUrl?.trim() || "/images/pitch-01.jpg",
        openTime: input.openTime,
        closeTime: input.closeTime,
        slotMinutes: Number(input.slotMinutes),
        fieldType: DEFAULT_FIELD_TYPE
      })
      .where(eq(fields.id, fieldId));

    return findById(fieldId);
  },

  async remove(fieldId) {
    const existing = await findById(fieldId);
    if (!existing) {
      return false;
    }

    await db.delete(fields).where(eq(fields.id, fieldId));
    return true;
  }
};

await ensureDefaultFields();
