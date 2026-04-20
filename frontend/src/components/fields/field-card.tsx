"use client";

import { Info, MapPin, Clock, Calendar } from "lucide-react";
import { Field } from "./types";
import { useState } from "react";

type FieldCardProps = {
  field: Field;
  onOpenBooking: (id: number) => void;
};

export function FieldCard({ field, onOpenBooking }: FieldCardProps) {
  const [isImageBroken, setIsImageBroken] = useState(false);

  return (
    <article className="premium-card">
      <div className="premium-img-wrapper">
        {isImageBroken ? (
          <div className="admin-field-card__img--fallback" style={{ height: "100%" }}>SB</div>
        ) : (
          <img
            className="premium-img"
            src={field.imageUrl}
            alt={field.name}
            onError={() => setIsImageBroken(true)}
          />
        )}
        <div className="premium-img-overlay"></div>
        <span className="status-chip premium-chip-overlay">{field.fieldType}</span>
      </div>
      
      <div className="premium-content">
        <h3 className="premium-title">{field.name}</h3>
        <div className="premium-meta-list">
          <div className="premium-meta-item">
            <Info size={16} />
            <span>{field.description}</span>
          </div>
          <div className="premium-meta-item">
            <MapPin size={16} />
            <span>{field.address}</span>
          </div>
          <div className="premium-meta-item">
            <Clock size={16} />
            <span>{field.openTime} - {field.closeTime} ({field.slotMinutes} phút/ca)</span>
          </div>
        </div>
        
        <div className="premium-footer">
          <div className="premium-price-box">
            <span className="premium-price-label">Giá thuê</span>
            <div>
              <span className="premium-price-value">{Number(field.pricePerHour).toLocaleString("vi-VN")}</span>
              <span className="premium-price-unit"> đ/h</span>
            </div>
          </div>
          <button className="button" onClick={() => onOpenBooking(field.id)} style={{ padding: "10px 20px" }}>
            <Calendar size={18} /> Đặt sân
          </button>
        </div>
      </div>
    </article>
  );
}
