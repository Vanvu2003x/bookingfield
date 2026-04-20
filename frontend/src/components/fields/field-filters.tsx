"use client";

import { SortOption } from "./types";

type FieldFiltersProps = {
  keyword: string;
  setKeyword: (val: string) => void;
  minPrice: string;
  setMinPrice: (val: string) => void;
  maxPrice: string;
  setMaxPrice: (val: string) => void;
  sortBy: SortOption;
  setSortBy: (val: SortOption) => void;
};

export function FieldFilters({
  keyword,
  setKeyword,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  sortBy,
  setSortBy,
}: FieldFiltersProps) {
  return (
    <section className="surface surface--soft animate-rise filters-container">
      <div className="control-grid control-grid--4">
        <label className="control">
          <strong>Tìm kiếm sân</strong>
          <input
            placeholder="Nhập tên, địa chỉ..."
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </label>

        <label className="control">
          <strong>Giá tối thiểu</strong>
          <input
            type="number"
            min={0}
            step={10000}
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
            placeholder="VD: 100000"
          />
        </label>

        <label className="control">
          <strong>Giá tối đa</strong>
          <input
            type="number"
            min={0}
            step={10000}
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder="VD: 500000"
          />
        </label>

        <label className="control">
          <strong>Sắp xếp theo</strong>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortOption)}>
            <option value="name-asc">Tên A-Z</option>
            <option value="name-desc">Tên Z-A</option>
            <option value="price-asc">Giá: Thấp đến Cao</option>
            <option value="price-desc">Giá: Cao đến Thấp</option>
          </select>
        </label>
      </div>
    </section>
  );
}
