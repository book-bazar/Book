import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import DiscountCodeModal from './components/DiscountCodeModal'
import DiscountCodeScreen from './components/DiscountCodeScreen'
import { BOOKS_PAGE_CSS } from './BooksPage'

export const DISCOUNT_PAGE_CSS = `
/* ── Discount Codes Page ── */
.discount-page {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: visible;
}

.discount-page > * {
  flex-shrink: 0;
}

.discount-page .books-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 0 32px;
}

.discount-tabs-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.discount-tabs-actions .books-search {
  margin-bottom: 0;
}

.discount-tabs-actions .discount-add-btn {
  height: 36px;
  margin: 0;
  padding: 0 16px;
  border-radius: 8px;
  background: #54ae44;
  color: #fff;
  font: 700 13px var(--dashboard-font);
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: none;
  transition: background 0.18s, box-shadow 0.18s;
}

.discount-tabs-actions .discount-add-btn:hover {
  background: #47973a;
  box-shadow: 0 4px 12px rgba(84, 174, 68, 0.25);
}

.discount-books-table {
  width: 100%;
  min-width: 980px;
  border-collapse: collapse;
  table-layout: fixed;
}

.discount-books-table th,
.discount-books-table td {
  box-sizing: border-box;
  padding: 0 14px;
}

.discount-books-table .dc-code { width: 130px; }
.discount-books-table .dc-type { width: 130px; }
.discount-books-table .dc-value { width: 100px; }
.discount-books-table .dc-min { width: 110px; }
.discount-books-table .dc-uses { width: 75px; }
.discount-books-table .dc-start { width: 125px; }
.discount-books-table .dc-expiry { width: 125px; }
.discount-books-table .dc-status { width: 110px; }
.discount-books-table .dc-actions { width: 80px; text-align: center; }

.discount-books-table th.dc-uses,
.discount-books-table td.dc-uses,
.discount-books-table th.dc-status,
.discount-books-table td.dc-status,
.discount-books-table th.dc-actions,
.discount-books-table td.dc-actions {
  text-align: center;
}

.discount-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  flex-shrink: 0;
  padding: 32px 32px 22px;
}

.discount-header h1 {
  margin: 0 0 5px;
  color: #2faa5c;
  font-size: 25px;
  font-weight: 750;
  letter-spacing: 0;
}

.discount-header p {
  margin: 0;
  color: #7f8fa3;
  font-size: 13px;
}

.discount-header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.discount-search {
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(320px, 34vw);
  height: 42px;
  padding: 0 15px;
  border: 1px solid #dfe8ef;
  border-radius: 22px;
  color: #98a9bd;
  background: #fff;
  box-shadow: 0 2px 8px rgba(42, 61, 72, 0.03);
}

.discount-search .ui-icon {
  width: 16px;
  height: 16px;
}

.discount-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  color: #253243;
  background: transparent;
  font: 13px var(--dashboard-font);
}

.discount-search input::placeholder {
  color: #a8b6c6;
}

.discount-add-btn {
  width: auto;
  height: 42px;
  margin: 0;
  padding: 0 24px;
  border-radius: 8px;
  background: #54ae44;
  color: #fff;
  font: 700 13px var(--dashboard-font);
  white-space: nowrap;
}

.discount-add-btn:hover {
  background: #47973a;
  box-shadow: 0 8px 18px rgba(84, 174, 68, 0.2);
}

.discount-alert {
  flex-shrink: 0;
  margin: 0 32px 14px;
  padding: 11px 14px;
  border: 1px solid #f1d5a4;
  border-radius: 8px;
  color: #8a5b12;
  background: #fff7e7;
  font-size: 12px;
  font-weight: 600;
}

.discount-table-wrap {
  flex: 1;
  min-height: 0;
  margin: 0 32px;
  overflow: auto;
  border: 1px solid #dfe8ef;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 16px 36px rgba(43, 63, 78, 0.05);
}

.discount-table {
  width: 100%;
  min-width: 980px;
  border-collapse: collapse;
  table-layout: fixed;
}

.discount-table thead th {
  height: 48px;
  padding: 0 20px;
  border-bottom: 1px solid #e5edf4;
  color: #3d4a5c;
  background: #f8fafc;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.2px;
  text-align: left;
  text-transform: uppercase;
}

.discount-table tbody td {
  height: 64px;
  padding: 0 20px;
  border-bottom: 1px solid #edf2f5;
  color: #4a5a6e;
  font-size: 13px;
  vertical-align: middle;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.discount-table tbody tr:last-child td {
  border-bottom: 0;
}

.discount-table tbody tr:hover td {
  background: #fbfdfb;
}

.dc-code { width: 150px; }
.dc-type { width: 160px; }
.dc-value { width: 120px; }
.dc-min { width: 140px; }
.dc-uses { width: 90px; text-align: center; }
.dc-expiry { width: 140px; }
.dc-status { width: 130px; }
.dc-actions { width: 80px; text-align: center; }

.discount-code-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 86px;
  height: 30px;
  padding: 0 12px;
  border: 1px solid #d4ebd0;
  border-radius: 7px;
  color: #3b872e;
  background: #f2f9f1;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.4px;
}

.discount-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 78px;
  height: 26px;
  padding: 0 12px;
  border-radius: 13px;
  font-size: 11px;
  font-weight: 750;
}

.discount-status.active {
  color: #38842c;
  background: #edf8eb;
}

.discount-status.inactive {
  color: #7a8797;
  background: #eef2f6;
}

.discount-status.scheduled {
  color: #966300;
  background: #fff6df;
}

.discount-status.expired {
  color: #c0392b;
  background: #fcebea;
}

.discount-row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.discount-edit-btn,
.discount-delete-btn {
  width: auto;
  height: 32px;
  margin: 0;
  padding: 0 13px;
  border-radius: 7px;
  font: 700 12px var(--dashboard-font);
}

.discount-edit-btn {
  border: 1px solid #d8e6dd;
  color: #2c5a3b;
  background: #fff;
}

.discount-edit-btn:hover {
  border-color: #25a85a;
  color: #25a85a;
  background: #f4fbf6;
  box-shadow: none;
}

.discount-delete-btn {
  border: 1px solid #f1c1bd;
  color: #c0392b;
  background: #fff;
}

.discount-delete-btn:hover {
  background: #fff1f0;
  box-shadow: none;
}

.discount-empty {
  height: 90px !important;
  text-align: center;
  color: #7f8fa3;
  font-size: 13px;
}

.discount-footer {
  flex-shrink: 0;
  padding: 14px 32px 18px;
  color: #6d7d90;
  font-size: 13px;
}

.discount-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: grid;
  place-items: center;
  padding: 22px;
  background: rgba(34, 42, 53, 0.48);
  backdrop-filter: blur(3px);
}

.discount-modal {
  width: min(638px, 100%);
  margin: 0;
  padding: 29px 32px 31px;
  border: 1px solid #eef2f5;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 32px 90px rgba(27, 39, 52, 0.28);
}

.discount-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.discount-modal-header h2 {
  margin: 0;
  color: #1f2937;
  font-size: 22px;
  font-weight: 800;
}

.discount-modal-close,
.discount-screen-close-icon {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 0;
  border: 1.5px solid #d1d5db;
  border-radius: 9px;
  color: #4b5563;
  background: #ffffff;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  transition: all 0.2s ease;
}

.discount-modal-close:hover,
.discount-screen-close-icon:hover {
  color: #54ae44 !important;
  border-color: #54ae44 !important;
  background: #f0fdf4 !important;
  box-shadow: 0 2px 8px rgba(84, 174, 68, 0.2) !important;
  transform: scale(1.05);
}

.discount-modal-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 18px;
}

.discount-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.discount-field span {
  color: #374151;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.3px;
  text-transform: uppercase;
}

.discount-field input,
.discount-field select {
  width: 100%;
  height: 48px;
  padding: 0 14px;
  border: 1.5px solid #d1d5db;
  border-radius: 8px;
  outline: 0;
  color: #1f2937;
  background: #fff;
  font: 14px var(--dashboard-font);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.discount-field input::placeholder {
  color: #9ca3af;
}

.discount-field input:focus,
.discount-field select:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.14);
}

.discount-modal-error,
.discount-screen-error {
  margin: 14px 0 0;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  font-size: 12.5px;
  font-weight: 600;
}

.discount-modal-actions,
.discount-screen-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #edf2f5;
}

.discount-cancel-btn,
.discount-screen-cancel-btn,
.discount-save-btn,
.discount-screen-save-btn {
  width: auto;
  min-width: 112px;
  height: 44px;
  margin: 0;
  padding: 0 24px;
  border-radius: 8px;
  font: 700 13.5px var(--dashboard-font);
  cursor: pointer;
  transition: all 0.18s ease;
}

.discount-cancel-btn,
.discount-screen-cancel-btn {
  border: 1.5px solid #d1d5db;
  color: #54ae44;
  background: #fff;
}

.discount-cancel-btn:hover,
.discount-screen-cancel-btn:hover {
  background: #f0fdf4;
  border-color: #54ae44;
}

.discount-save-btn,
.discount-screen-save-btn {
  background: #54ae44;
  border: none;
  color: #fff;
  box-shadow: 0 2px 8px rgba(84, 174, 68, 0.2);
}

.discount-save-btn:hover,
.discount-screen-save-btn:hover {
  background: #47973a;
  box-shadow: 0 4px 12px rgba(84, 174, 68, 0.32);
}

.discount-cancel-btn:disabled,
.discount-screen-cancel-btn:disabled,
.discount-save-btn:disabled,
.discount-screen-save-btn:disabled,
.discount-modal-close:disabled,
.discount-screen-close-icon:disabled {
  opacity: 0.65;
  cursor: default;
}

/* ── Full Screen View for Discount Offers (No popup design) ── */
.discount-fs-root {
  position: fixed;
  inset: var(--top-nav-height, 64px) 0 0 0 !important;
  left: 0 !important;
  width: 100% !important;
  background: #ffffff !important;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding: 24px 40px 48px;
  box-sizing: border-box;
  z-index: 20;
}

.discount-fs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20px;
  border-bottom: 1px solid #f1f5f9;
  flex-shrink: 0;
}

.discount-fs-header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.discount-fs-back-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid transparent;
  background: transparent;
  color: #1e293b;
  cursor: pointer;
  transition: all 0.2s ease;
}

.discount-fs-back-btn:hover {
  color: #54ae44 !important;
  border-color: #54ae44 !important;
  background: #f0fdf4 !important;
}
.discount-fs-back-btn:hover svg {
  color: #54ae44 !important;
  stroke: #54ae44 !important;
  background: transparent !important;
}

.discount-fs-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.discount-fs-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.2;
}

.discount-fs-subtitle {
  font-size: 13px;
  color: #94a3b8;
  font-weight: 400;
}

.discount-fs-header-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.discount-fs-cancel-btn {
  height: 40px;
  padding: 0 22px;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 8px;
  color: #475569;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.discount-fs-cancel-btn:hover {
  color: #54ae44;
  border-color: #54ae44;
  background: #f0fdf4;
}

.discount-fs-create-btn {
  height: 40px;
  padding: 0 24px;
  background: #54ae44;
  border: none;
  border-radius: 8px;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(84, 174, 68, 0.25);
  transition: all 0.2s ease;
}

.discount-fs-create-btn:hover {
  background: #469938;
  box-shadow: 0 6px 18px rgba(84, 174, 68, 0.35);
}

.discount-fs-create-btn:disabled,
.discount-fs-cancel-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.discount-fs-body {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 40px;
  padding-top: 28px;
  align-items: start;
}

.discount-fs-section-title {
  margin: 0 0 20px 0;
  font-size: 16px;
  font-weight: 700;
  color: #334155;
}

.discount-fs-form-grid {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.discount-fs-row-two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.discount-fs-row-three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.discount-fs-field {
  width: 100%;
}

.discount-fs-input {
  width: 100%;
  height: 48px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 0 16px;
  font-size: 14px;
  color: #1e293b;
  background: #ffffff;
  box-sizing: border-box;
  outline: none;
  transition: all 0.2s ease;
  font-family: inherit;
}

.discount-fs-select {
  width: 100%;
  height: 48px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 0 36px 0 16px;
  font-size: 14px;
  color: #1e293b;
  background-color: #ffffff;
  background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1.5 1.75L6 6.25L10.5 1.75' stroke='%2354ae44' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  cursor: pointer;
  box-sizing: border-box;
  outline: none;
  transition: all 0.2s ease;
  font-family: inherit;
}

.discount-fs-select:hover {
  border-color: #54ae44;
}

.discount-fs-input::placeholder {
  color: #94a3b8;
  font-size: 13.5px;
}

.discount-fs-input:focus,
.discount-fs-select:focus {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}

.discount-fs-select-trigger {
  width: 100%;
  height: 48px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 0 16px;
  font-size: 14px;
  color: #1e293b;
  background: #ffffff;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.discount-fs-select-trigger:hover {
  border-color: #54ae44;
}

.discount-fs-select-trigger.open {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}

.discount-fs-dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  background: #ffffff;
  border: 1.5px solid #d5ebd3;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(24, 38, 28, 0.12);
  z-index: 60;
  padding: 8px;
  box-sizing: border-box;
}

.discount-fs-dropdown-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
  color: #1e293b;
  font-size: 13.5px;
}

.discount-fs-dropdown-item:hover {
  background: #f0fdf4;
  color: #54ae44;
}

.discount-fs-dropdown-item.selected {
  background: #54ae44;
  color: #ffffff;
  font-weight: 600;
}

.discount-fs-dropdown-item.selected:hover {
  background: #469938;
  color: #ffffff;
}

.discount-fs-dropdown-item .item-check {
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
}

/* ── Searchable Dropdown Menu Styles ── */
.discount-fs-searchable-field {
  position: relative;
  width: 100%;
}

.discount-fs-searchable-search-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1.5px solid #d5ebd3;
  border-radius: 8px;
  padding: 0 12px;
  background: #f8fafc;
  margin-bottom: 8px;
  transition: all 0.18s ease;
}

.discount-fs-searchable-search-wrap:focus-within {
  border-color: #54ae44;
  background: #ffffff;
  box-shadow: 0 0 0 2.5px rgba(84, 174, 68, 0.18);
}

.discount-fs-searchable-search-input {
  width: 100%;
  height: 38px;
  border: none;
  background: transparent;
  outline: none;
  font-size: 13.5px;
  color: #1e293b;
  font-family: inherit;
}

.discount-fs-searchable-search-input::placeholder {
  color: #94a3b8;
}

.discount-fs-searchable-list {
  max-height: 220px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.discount-fs-searchable-list::-webkit-scrollbar {
  width: 6px;
}

.discount-fs-searchable-list::-webkit-scrollbar-track {
  background: #f1f5f9;
  border-radius: 4px;
}

.discount-fs-searchable-list::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

.discount-fs-searchable-list::-webkit-scrollbar-thumb:hover {
  background: #54ae44;
}

.discount-fs-searchable-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
  color: #1e293b;
  font-size: 13px;
  gap: 8px;
}

.discount-fs-searchable-item:hover {
  background: #f0fdf4;
  color: #54ae44;
}

.discount-fs-searchable-item.selected {
  background: #54ae44 !important;
  color: #ffffff !important;
  font-weight: 600;
}

.discount-fs-searchable-item.selected .item-book-title,
.discount-fs-searchable-item.selected .item-book-sub,
.discount-fs-searchable-item.selected .item-check,
.discount-fs-searchable-item.selected .item-badge {
  color: #ffffff !important;
}

.discount-fs-searchable-item.selected:hover {
  background: #469938 !important;
  color: #ffffff !important;
}

.discount-fs-book-option-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  overflow: hidden;
  flex: 1;
}

.discount-fs-book-icon {
  font-size: 16px;
  line-height: 1;
  flex-shrink: 0;
}

.item-book-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.item-book-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-book-sub {
  font-size: 11.5px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.discount-fs-searchable-empty {
  padding: 18px 12px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
}

.discount-fs-select-trigger .selected-text {
  color: #1e293b;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-right: 8px;
}

.discount-fs-select-trigger .placeholder-text {
  color: #94a3b8;
  font-size: 13.5px;
}

.discount-fs-notched-field {
  position: relative;
  width: 100%;
}

.discount-fs-notch-label {
  position: absolute;
  top: -9px;
  left: 14px;
  background: #ffffff;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  color: #54ae44;
  z-index: 2;
  pointer-events: none;
  line-height: 1;
  letter-spacing: 0.2px;
}

.discount-fs-date-input {
  color: #334155;
  cursor: pointer;
}

.discount-fs-banner-dropzone {
  border: 2px dashed #cbd5e1;
  border-radius: 14px;
  background: #fafbfc;
  min-height: 270px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s ease;
  outline: none;
}

.discount-fs-banner-dropzone:hover {
  border-color: #54ae44;
  background: #f4fbf2;
}

.discount-fs-banner-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.discount-fs-camera-icon-wrap {
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.discount-fs-upload-prompt {
  font-size: 14px;
  font-weight: 700;
  color: #334155;
}

.discount-fs-upload-hint {
  font-size: 12px;
  color: #94a3b8;
}

.discount-fs-banner-preview-wrap {
  position: relative;
  width: 100%;
  height: 220px;
  border-radius: 10px;
  overflow: hidden;
}

.discount-fs-banner-preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.discount-fs-banner-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.discount-fs-banner-preview-wrap:hover .discount-fs-banner-overlay {
  opacity: 1;
}

.discount-fs-banner-remove-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: #ef4444;
  color: #ffffff;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.discount-fs-error-box {
  margin-top: 18px;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 13px;
  font-weight: 600;
}

/* ── Schedule Section ── */
.discount-fs-schedule-section {
  grid-column: 1 / -1;
  margin-top: 10px;
  padding-top: 24px;
  border-top: 1px solid #f1f5f9;
}

.discount-fs-section-desc {
  display: block;
  font-size: 13px;
  color: #64748b;
  margin: -12px 0 20px 0;
  line-height: 1.4;
}

.discount-fs-schedule-grid {
  display: grid;
  grid-template-columns: 260px 220px auto;
  gap: 20px;
  align-items: center;
  margin-bottom: 16px;
}

/* ── Schedule Time Picker with AM / PM ── */
.discount-fs-time-picker-wrapper {
  width: 100%;
  height: 48px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  padding: 4px 6px 4px 14px;
  box-sizing: border-box;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.2s ease;
}

.discount-fs-time-picker-wrapper:hover {
  border-color: #54ae44;
}

.discount-fs-time-picker-wrapper.focused {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.15);
}

.discount-fs-time-picker-wrapper.disabled {
  background: #f8fafc;
  cursor: not-allowed;
}

.discount-fs-time-input-side {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
}

.discount-fs-time-clock-icon {
  flex-shrink: 0;
  stroke: #54ae44;
}

.discount-fs-time-text-input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 15px;
  font-weight: 600;
  color: #1e293b;
  width: 100%;
  letter-spacing: 0.5px;
  font-family: inherit;
}

.discount-fs-time-text-input::placeholder {
  color: #94a3b8;
  font-weight: 400;
}

.discount-fs-ampm-segmented {
  display: inline-flex;
  align-items: center;
  background: #f1f5f9;
  border-radius: 8px;
  padding: 3px;
  gap: 3px;
  flex-shrink: 0;
  user-select: none;
}

.discount-fs-ampm-btn {
  height: 32px;
  padding: 0 13px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #64748b;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.18s ease;
  line-height: 1;
}

.discount-fs-ampm-btn:hover:not(.active) {
  color: #1e293b;
  background: rgba(255, 255, 255, 0.6);
}

.discount-fs-ampm-btn.active {
  background: #54ae44;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(84, 174, 68, 0.35);
}

.discount-fs-ampm-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.discount-fs-clear-schedule-btn {
  height: 42px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid #fed7aa;
  background: #fff7ed;
  color: #c2410c;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}

.discount-fs-clear-schedule-btn:hover {
  background: #ffedd5;
  border-color: #ea580c;
}

.discount-fs-schedule-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-radius: 10px;
  font-size: 13.5px;
  line-height: 1.5;
}

.discount-fs-schedule-banner.scheduled {
  background: #f0fdf4;
  border: 1.5px solid #86efac;
  color: #166534;
}

.discount-fs-schedule-banner.immediate {
  background: #f8fafc;
  border: 1.5px solid #e2e8f0;
  color: #475569;
}

@media (max-width: 960px) {
  .discount-fs-body {
    grid-template-columns: 1fr;
  }
  .discount-fs-row-three {
    grid-template-columns: 1fr;
  }
  .discount-fs-row-dates {
    grid-template-columns: 1fr;
  }
  .discount-fs-schedule-grid {
    grid-template-columns: 1fr;
  }
}
`


function DiscountActionMenu({ discountCode, onEdit, onDelete }) {
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  const open = () => {
    const rect = btnRef.current.getBoundingClientRect()
    const menuWidth = 124
    const left = Math.min(
      window.innerWidth - menuWidth - 12,
      Math.max(12, rect.left + (rect.width / 2) - (menuWidth / 2))
    )
    setPos({ top: rect.bottom + 6, left })
    setIsOpen((o) => !o)
  }

  useEffect(() => {
    if (!isOpen) return
    const close = (e) => {
      if (!btnRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [isOpen])

  return (
    <div className="books-action-cell">
      <button
        ref={btnRef}
        type="button"
        className={`books-more-btn ${isOpen ? 'active' : ''}`}
        onClick={open}
        aria-label="Discount actions"
      >
        ⋮
      </button>
      {isOpen && createPortal(
        <div
          ref={menuRef}
          className="books-action-menu"
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 9999, width: 124 }}
        >
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onEdit(discountCode)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            Edit
          </button>
          <button
            type="button"
            className="books-action-delete"
            onClick={() => {
              setIsOpen(false)
              onDelete(discountCode)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
            Delete
          </button>
        </div>,
        document.body
      )}
    </div>
  )
}

const toDateInputValue = (value) => {
  if (!value) return ''
  const date = String(value).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''
}

const formatDiscountDate = (value) => {
  const date = toDateInputValue(value)
  if (!date) return '-'
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatDiscountMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`

const formatDiscountValue = (discount) => {
  if (discount.type === 'percentage') return `${Number(discount.value || 0)}%`
  if (discount.type === 'buy1get1') return 'Buy 1 Get 1'
  return formatDiscountMoney(discount.value)
}

const isDiscountExpired = (expiryValue) => {
  if (!expiryValue) return false
  const raw = String(expiryValue).trim()
  const dateOnlyMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const expiryTime = dateOnlyMatch
    ? new Date(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3]),
        23,
        59,
        59,
        999
      ).getTime()
    : new Date(raw).getTime()
  return !Number.isNaN(expiryTime) && expiryTime < Date.now()
}

const mapDiscountRow = (row) => {
  const expiryDate = row.expiry_date || row.expiryDate || ''
  const isExpired = isDiscountExpired(expiryDate)
  const rawStatus = String(row.status || 'active').toLowerCase()
  const status = isExpired && (rawStatus === 'active' || rawStatus === 'scheduled') ? 'expired' : rawStatus
  const type = row.type || 'percentage'
  return {
    ...row,
    minOrder: row.min_order ?? row.minOrder ?? 0,
    userLimit: row.user_limit ?? row.userLimit ?? 0,
    forTarget: row.for_target ?? row.forTarget ?? 'stores',
    targetBook: row.target_book ?? row.targetBook ?? 'all',
    targetBookTitle: row.target_book_title ?? row.targetBookTitle ?? 'All Books',
    storeType: row.store_type ?? row.storeType ?? '',
    storeName: row.store_name ?? row.storeName ?? '',
    bannerImage: row.banner_image ?? row.bannerImage ?? '',
    firstOrder: row.first_order ?? row.firstOrder ?? false,
    createdAt: row.created_at ?? row.createdAt ?? null,
    startDate: row.start_date ?? row.startDate ?? null,
    expiryDate,
    scheduledDate: row.scheduled_date ?? row.scheduledDate ?? '',
    scheduledTime: row.scheduled_time ?? row.scheduledTime ?? '',
    scheduledAt: row.scheduled_at ?? row.scheduledAt ?? null,
    isScheduled: row.is_scheduled ?? row.isScheduled ?? false,
    status,
    typeLabel: type === 'percentage' ? 'Percentage' : type === 'buy1get1' ? 'Buy 1 Get 1' : 'Flat',
    statusLabel: status.charAt(0).toUpperCase() + status.slice(1),
  }
}

const toDiscountDbPayload = (payload) => ({
  code: String(payload.code || '').trim().toUpperCase(),
  name: payload.name || payload.code || '',
  description: payload.description || '',
  type: payload.type || 'percentage',
  value: Number(payload.value || 0),
  min_order: Number(payload.minOrder ?? payload.min_order ?? 0),
  user_limit: Number(payload.userLimit ?? payload.user_limit ?? 0),
  for_target: payload.forTarget ?? payload.for_target ?? 'stores',
  target_book: payload.targetBook ?? payload.target_book ?? 'all',
  target_book_title: payload.targetBookTitle ?? payload.target_book_title ?? 'All Books',
  store_type: payload.storeType ?? payload.store_type ?? '',
  store_name: payload.storeName ?? payload.store_name ?? '',
  banner_image: payload.bannerImage ?? payload.banner_image ?? '',
  first_order: Boolean(payload.firstOrder ?? payload.first_order),
  start_date: payload.startDate || null,
  expiry_date: payload.expiryDate,
  scheduled_date: payload.scheduledDate || '',
  scheduled_time: payload.scheduledTime || '',
  scheduled_at: payload.scheduledAt || null,
  is_scheduled: Boolean(payload.isScheduled),
  status: payload.status || (payload.isScheduled ? 'scheduled' : 'active'),
})

export default function DiscountCodesPage() {
  const [discountCodes, setDiscountCodes] = useState([])
  const [tab, setTab] = useState('All')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewMode, setViewMode] = useState('list')
  const [editingCode, setEditingCode] = useState(null)
  const [saving, setSaving] = useState(false)
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)

  const fetchDiscountCodes = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data, error: fetchErr } = await supabase
        .from('discount_codes')
        .select('*')
        .order('created_at', { ascending: false })
      if (fetchErr) {
        throw new Error(fetchErr.message || 'Failed to load discount codes')
      }
      setDiscountCodes((data || []).map(mapDiscountRow))
    } catch (requestError) {
      setDiscountCodes([])
      setError(requestError.message || 'Failed to load discount codes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(fetchDiscountCodes, 0)
    return () => window.clearTimeout(timer)
  }, [fetchDiscountCodes])

  const openAddForm = () => {
    setEditingCode(null)
    setViewMode('form')
  }

  const openEditForm = (discountCode) => {
    setEditingCode(discountCode)
    setViewMode('form')
  }

  const saveDiscountCode = async (payload) => {
    setSaving(true)
    setError('')
    const isEditing = Boolean(editingCode)
    try {
      const dbPayload = toDiscountDbPayload(payload)
      const queryBuilder = isEditing
        ? supabase.from('discount_codes').update(dbPayload).eq('id', editingCode.id).select().single()
        : supabase.from('discount_codes').insert(dbPayload).select().single()

      const { data, error: saveErr } = await queryBuilder
      if (saveErr || !data) {
        return { ok: false, message: saveErr?.message || 'Failed to save discount code' }
      }

      const mapped = mapDiscountRow(data)
      setDiscountCodes((current) => isEditing
        ? current.map((item) => item.id === editingCode.id ? mapped : item)
        : [mapped, ...current]
      )
      return { ok: true }
    } catch (requestError) {
      const message = requestError.message || 'Unable to reach Supabase'
      setError(message)
      return { ok: false, message }
    } finally {
      setSaving(false)
    }
  }

  const deleteDiscountCode = async (discountCode) => {
    if (!window.confirm(`Delete discount code ${discountCode.code}?`)) return
    setError('')
    try {
      const { error: delErr } = await supabase
        .from('discount_codes')
        .delete()
        .eq('id', discountCode.id)
      if (delErr) {
        setError(delErr.message || 'Failed to delete discount code')
        return
      }
      setDiscountCodes((current) => current.filter((item) => item.id !== discountCode.id))
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach Supabase. Discount code was not deleted.')
    }
  }

  const counts = {
    total: discountCodes.length,
    active: discountCodes.filter((d) => (d.status || '').toLowerCase() === 'active').length,
    scheduled: discountCodes.filter((d) => (d.status || '').toLowerCase() === 'scheduled').length,
    inactive: discountCodes.filter((d) => (d.status || '').toLowerCase() === 'inactive').length,
    expired: discountCodes.filter((d) => (d.status || '').toLowerCase() === 'expired').length,
  }

  const filteredCodes = discountCodes
    .filter((d) => {
      const statusLower = (d.status || '').toLowerCase()
      if (tab === 'Active') return statusLower === 'active'
      if (tab === 'Scheduled') return statusLower === 'scheduled'
      if (tab === 'Inactive') return statusLower === 'inactive'
      if (tab === 'Expired') return statusLower === 'expired'
      return true
    })
    .filter((discountCode) =>
      [
        discountCode.code,
        discountCode.typeLabel,
        discountCode.statusLabel,
        discountCode.status,
        formatDiscountValue(discountCode),
        formatDiscountMoney(discountCode.minOrder),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase())
    )

  const totalPages = Math.max(1, Math.ceil(filteredCodes.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginatedCodes = filteredCodes.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  const changeTab = (t) => {
    setTab(t)
    setCurrentPage(1)
  }

  const changeQuery = (e) => {
    setQuery(e.target.value)
    setCurrentPage(1)
  }

  if (viewMode === 'form') {
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS }} />
        <DiscountCodeScreen
          discountCode={editingCode}
          onClose={() => {
            setViewMode('list')
            setEditingCode(null)
          }}
          onSave={async (payload) => {
            const res = await saveDiscountCode(payload)
            if (res?.ok) {
              setViewMode('list')
              setEditingCode(null)
            }
            return res
          }}
          saving={saving}
        />
      </>
    )
  }

  return (
    <section className="books-page discount-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS + '\n' + DISCOUNT_PAGE_CSS }} />

      <div className="books-header">
        <div className="books-title">
          <h1>Discounts</h1>
          <p>Create and manage promo codes and offers.</p>
        </div>

        <div className="books-stat-cards">
          <div
            className="books-stat-card total"
            onClick={() => changeTab('All')}
            title="Total Discounts"
          >
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Total Discounts</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div
            className="books-stat-card active"
            onClick={() => changeTab('Active')}
            title="Active Discounts"
          >
            <div className="books-stat-icon active">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Active</span>
              <strong className="books-stat-val">{counts.active}</strong>
            </div>
          </div>

          <div
            className="books-stat-card expired"
            onClick={() => changeTab('Expired')}
            title="Expired Discounts"
          >
            <div className="books-stat-icon expired">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Expired</span>
              <strong className="books-stat-val">{counts.expired}</strong>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="books-load-error" role="status">{error}</div>}

      <div className="books-tabs-row">
        <div className="books-tabs">
          <button type="button" className={tab === 'All' ? 'active' : ''} onClick={() => changeTab('All')}>
            All <span className={`books-tab-count ${tab === 'All' ? 'active-count' : ''}`}>{counts.total}</span>
          </button>
          <button type="button" className={tab === 'Active' ? 'active' : ''} onClick={() => changeTab('Active')}>
            Active <span className={`books-tab-count ${tab === 'Active' ? 'active-count' : ''}`}>{counts.active}</span>
          </button>
          <button type="button" className={tab === 'Scheduled' ? 'active' : ''} onClick={() => changeTab('Scheduled')}>
            Scheduled <span className={`books-tab-count ${tab === 'Scheduled' ? 'active-count' : ''}`}>{counts.scheduled}</span>
          </button>
          <button type="button" className={tab === 'Inactive' ? 'active' : ''} onClick={() => changeTab('Inactive')}>
            Inactive <span className={`books-tab-count ${tab === 'Inactive' ? 'active-count' : ''}`}>{counts.inactive}</span>
          </button>
          <button type="button" className={tab === 'Expired' ? 'active' : ''} onClick={() => changeTab('Expired')}>
            Expired <span className={`books-tab-count ${tab === 'Expired' ? 'active-count' : ''}`}>{counts.expired}</span>
          </button>
        </div>

        <div className="discount-tabs-actions">
          <label className="books-search">
            <Icon name="search" />
            <input value={query} onChange={changeQuery} placeholder="Search codes…" />
          </label>
          <button type="button" className="discount-add-btn" onClick={openAddForm}>
            Add Discount
          </button>
        </div>
      </div>

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table discount-books-table">
            <colgroup>
              <col className="dc-code" />
              <col className="dc-type" />
              <col className="dc-value" />
              <col className="dc-min" />
              <col className="dc-uses" />
              <col className="dc-start" />
              <col className="dc-expiry" />
              <col className="dc-status" />
              <col className="dc-actions" />
            </colgroup>
            <thead>
              <tr>
                <th className="dc-code">CODE</th>
                <th className="dc-type">TYPE</th>
                <th className="dc-value">VALUE</th>
                <th className="dc-min">MIN ORDER</th>
                <th className="dc-uses">USES</th>
                <th className="dc-start">START DATE</th>
                <th className="dc-expiry">EXPIRY DATE</th>
                <th className="dc-status">STATUS</th>
                <th className="dc-actions">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={9} className="books-empty">Loading discount codes…</td></tr>
              )}
              {!loading && paginatedCodes.length === 0 && (
                <tr><td colSpan={9} className="books-empty">No discount codes found.</td></tr>
              )}
              {!loading && paginatedCodes.map((discountCode) => (
                <tr key={discountCode.id}>
                  <td className="dc-code">
                    <span className="discount-code-pill">{discountCode.code}</span>
                  </td>
                  <td className="dc-type">
                    {discountCode.typeLabel || (discountCode.type === 'percentage' ? 'Percentage' : discountCode.type === 'buy1get1' ? 'Buy 1 Get 1' : 'Flat')}
                  </td>
                  <td className="dc-value">{formatDiscountValue(discountCode)}</td>
                  <td className="dc-min">{formatDiscountMoney(discountCode.minOrder)}</td>
                  <td className="dc-uses">{discountCode.uses ?? 0}</td>
                  <td className="dc-start">{formatDiscountDate(discountCode.startDate || discountCode.createdAt)}</td>
                  <td className="dc-expiry">{formatDiscountDate(discountCode.expiryDate)}</td>
                  <td className="dc-status">
                    <span className={`discount-status ${(discountCode.status || 'active').toLowerCase()}`}>
                      {discountCode.statusLabel || (discountCode.status || 'active').replace(/^\w/, letter => letter.toUpperCase())}
                    </span>
                  </td>
                  <td className="dc-actions">
                    <DiscountActionMenu
                      discountCode={discountCode}
                      onEdit={openEditForm}
                      onDelete={deleteDiscountCode}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="books-footer">
        <span className="books-showing">
          Showing {filteredCodes.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filteredCodes.length)} of {filteredCodes.length} entries
        </span>
        <div className="books-pagination">
          <span className="books-page-size-label">Show</span>
          <select className="books-page-size" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
            {[5, 10, 20].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="books-page-size-label">entries</span>
          <button className="books-pg-btn" type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>‹</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} type="button" className={`books-pg-btn ${p === safeCurrentPage ? 'current' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
          ))}
          <button className="books-pg-btn books-pg-next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)}>Next ›</button>
        </div>
      </div>
    </section>
  )
}
