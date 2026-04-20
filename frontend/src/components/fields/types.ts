export type Field = {
  id: number;
  name: string;
  description: string;
  address: string;
  pricePerHour: number;
  imageUrl: string;
  fieldType: "Sân 7";
  openTime: string;
  closeTime: string;
  slotMinutes: number;
};

export type SlotStatus = "available" | "booked" | "maintenance";

export type Slot = {
  startTime: string;
  endTime: string;
  status: SlotStatus;
};

export type FieldSlotsResponse = {
  fieldId: number;
  bookingDate: string;
  slots: Slot[];
};

export type SortOption = "name-asc" | "name-desc" | "price-asc" | "price-desc";

export type BookingSuccessData = {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
};
