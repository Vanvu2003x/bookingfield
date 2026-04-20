"use client";

import { useEffect, useMemo, useState } from "react";
import { SiteShell } from "@/components/site-shell";
import { apiFetch } from "@/lib/api-client";
import { getAccessToken } from "@/lib/client-auth";
import { toast } from "@/lib/ui-toast";
import {
  BookingSuccessData,
  Field,
  FieldSlotsResponse,
  Slot,
  SortOption
} from "@/components/fields/types";
import { FieldFilters } from "@/components/fields/field-filters";
import { FieldCard } from "@/components/fields/field-card";
import { BookingModal } from "@/components/fields/booking-modal";

import "./fields.css";

const todayString = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const slotStatusLabel = {
  available: "Trống",
  booked: "Đã đặt",
  maintenance: "Bảo trì"
};

export default function FieldsPage() {
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("name-asc");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFieldId, setSelectedFieldId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [slotsData, setSlotsData] = useState<FieldSlotsResponse | null>(null);
  const [slotLoading, setSlotLoading] = useState(false);
  const [bookingLoadingStart, setBookingLoadingStart] = useState<string | null>(null);
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState<BookingSuccessData | null>(null);
  const [confirmSlot, setConfirmSlot] = useState<Slot | null>(null);
  const [slotWarning, setSlotWarning] = useState<string | null>(null);

  const loadFields = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Field[]>("/fields");
      setFields(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không tải được danh sách sân.");
    } finally {
      setLoading(false);
    }
  };

  const loadSlots = async (fieldId: number, date: string) => {
    setSlotLoading(true);
    try {
      const data = await apiFetch<FieldSlotsResponse>(`/fields/${fieldId}/slots?date=${date}`);
      setSlotsData(data);
      setBookingMessage("");
    } catch (error) {
      const text = error instanceof Error ? error.message : "Không tải được danh sách khung giờ.";
      setBookingMessage(text);
      toast.error(text);
    } finally {
      setSlotLoading(false);
    }
  };

  useEffect(() => {
    void loadFields();
  }, []);

  useEffect(() => {
    if (!isModalOpen || !selectedFieldId) return;
    void loadSlots(selectedFieldId, selectedDate);
  }, [selectedFieldId, selectedDate, isModalOpen]);

  const filteredFields = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    const minValue = minPrice ? Number(minPrice) : null;
    const maxValue = maxPrice ? Number(maxPrice) : null;

    const filtered = fields.filter((field) => {
      const haystack = `${field.name} ${field.address} ${field.description}`.toLowerCase();
      if (normalizedKeyword && !haystack.includes(normalizedKeyword)) return false;
      if (minValue !== null && Number.isFinite(minValue) && field.pricePerHour < minValue) return false;
      if (maxValue !== null && Number.isFinite(maxValue) && field.pricePerHour > maxValue) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === "name-asc") return a.name.localeCompare(b.name, "vi");
      if (sortBy === "name-desc") return b.name.localeCompare(a.name, "vi");
      if (sortBy === "price-asc") return a.pricePerHour - b.pricePerHour;
      return b.pricePerHour - a.pricePerHour;
    });

    return filtered;
  }, [fields, keyword, minPrice, maxPrice, sortBy]);

  const openBookingModal = (fieldId: number) => {
    if (!getAccessToken()) {
      setSlotWarning("Bạn cần đăng nhập để thực hiện đặt sân. Vui lòng đăng nhập và thử lại.");
      setIsModalOpen(true);
      return;
    }
    setSelectedFieldId(fieldId);
    setBookingMessage("");
    setBookingSuccess(null);
    setSlotsData(null);
    setIsModalOpen(true);
  };

  const closeBookingModal = () => {
    setIsModalOpen(false);
    setTimeout(() => {
      setSelectedFieldId(null);
      setBookingSuccess(null);
      setConfirmSlot(null);
      setSlotWarning(null);
    }, 200);
  };

  const handleSlotClick = (slot: Slot) => {
    if (slot.status === "booked" || slot.status === "maintenance") {
      setSlotWarning("Khung giờ này đã được đặt hoặc đang bảo trì. Bạn không thể tiếp tục đặt.");
      return;
    }
    setConfirmSlot(slot);
  };

  const selectedField = useMemo(() => fields.find((f) => f.id === selectedFieldId) || null, [fields, selectedFieldId]);

  const executeBooking = async () => {
    if (!selectedFieldId || !selectedField || !confirmSlot) return;
    setBookingLoadingStart(confirmSlot.startTime);
    setBookingMessage("");
    setBookingSuccess(null);

    try {
      await apiFetch("/bookings", {
        method: "POST",
        body: JSON.stringify({
          fieldId: selectedFieldId,
          bookingDate: selectedDate,
          startTime: confirmSlot.startTime
        })
      });
      toast.success("Đặt sân thành công.");
      setBookingSuccess({
        id: selectedField.id,
        date: selectedDate,
        startTime: confirmSlot.startTime,
        endTime: confirmSlot.endTime,
        price: selectedField.pricePerHour
      });
      await loadSlots(selectedFieldId, selectedDate);
    } catch (error) {
      const text = error instanceof Error ? error.message : "Đặt sân thất bại. Vui lòng đăng nhập để đặt sân.";
      setBookingMessage(text);
      toast.error(text);
    } finally {
      setBookingLoadingStart(null);
      setConfirmSlot(null);
    }
  };

  return (
    <SiteShell>
      <section className="ops-banner ops-banner--fields animate-rise">
        <div className="ops-banner__inner">
          <h1>Danh sách sân bóng</h1>
          <p>Khám phá không gian chất lượng, trải nghiệm thể thao đẳng cấp.</p>
        </div>
      </section>

      <FieldFilters
        keyword={keyword}
        setKeyword={setKeyword}
        minPrice={minPrice}
        setMinPrice={setMinPrice}
        maxPrice={maxPrice}
        setMaxPrice={setMaxPrice}
        sortBy={sortBy}
        setSortBy={setSortBy}
      />

      <section className="animate-rise" style={{ marginTop: 24 }}>
        <div className="section-head" style={{ marginBottom: 20 }}>
          <h2 className="section-title">Các sân đang hoạt động</h2>
          <span className="status-chip status-chip--ok">{filteredFields.length} kết quả</span>
        </div>

        <div className="premium-fields-grid">
          {filteredFields.length === 0 && !loading ? (
            <div className="surface" style={{ gridColumn: "1 / -1", textAlign: "center", padding: 40 }}>
              <p className="muted">Không có sân phù hợp với bộ lọc của bạn.</p>
            </div>
          ) : (
            filteredFields.map((field) => <FieldCard key={field.id} field={field} onOpenBooking={openBookingModal} />)
          )}
        </div>
      </section>

      <BookingModal
        isOpen={isModalOpen}
        field={selectedField}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        slotsData={slotsData}
        slotLoading={slotLoading}
        bookingLoadingStart={bookingLoadingStart}
        bookingMessage={bookingMessage}
        bookingSuccess={bookingSuccess}
        confirmSlot={confirmSlot}
        setConfirmSlot={setConfirmSlot}
        slotWarning={slotWarning}
        setSlotWarning={setSlotWarning}
        onClose={closeBookingModal}
        onSlotClick={handleSlotClick}
        onExecuteBooking={executeBooking}
        statusLabels={slotStatusLabel}
      />
    </SiteShell>
  );
}
