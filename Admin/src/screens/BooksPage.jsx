import { useEffect, useState } from 'react'
import { supabase } from '../config/supabase'
import Icon from './components/Icon'
import { LiveToggle, BookActionMenu, BookViewModal, BookEditModal, BookDeleteModal, BookStockModal } from './components/BookComponents'

const formatAdminPrice = (value) => {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount.toFixed(2) : (value || '0.00')
}

const mapApiBookToAdminBook = (book) => ({
  ...book,
  id: book.id || book._id || book.isbn || book.title,
  bookId: book.book_id || book.bookId || '',
  authorId: book.author_id || book.authorId || '',
  name: book.name || book.title || 'Untitled Book',
  category: book.category || 'Uncategorized',
  rupeesPrice: book.rupees_price ?? book.rupeesPrice ?? '',
  mrp: book.mrp || formatAdminPrice(book.rupees_price ?? book.price),
  price: formatAdminPrice(book.price ?? book.rupees_price),
  appPrice: book.app_price ?? book.appPrice ?? '',
  live: Boolean(book.live ?? book.approved),
  status: book.status || (book.is_scheduled ? 'scheduled' : (book.approved ? 'active' : 'pending')),
  image: book.image || book.files?.cover?.url || '',
  stock: Number(book.stock !== undefined ? book.stock : (book.book_stock ?? book.bookStock ?? 0)),
  bookStock: String(book.book_stock ?? book.bookStock ?? book.stock ?? 0),
  createdAt: book.created_at || book.createdAt || '',
  publishedDate: book.published_date || book.publishedDate || '',
  scheduledDate: book.scheduled_date || book.scheduledDate || '',
  scheduledTime: book.scheduled_time || book.scheduledTime || '',
  scheduledAt: book.scheduled_at || book.scheduledAt || '',
  isScheduled: Boolean(book.is_scheduled ?? book.isScheduled ?? (book.status === 'scheduled')),
})

export const BOOKS_PAGE_CSS = `
/* ── Books Page ── */
.books-page { position: fixed; inset: var(--top-nav-height, 64px) 0 0 0 !important; left: 0 !important; width: 100% !important; display: flex; flex-direction: column; background: #fff; overflow: visible; }
.books-page > * { flex-shrink: 0; }
.books-page .books-table-wrap { flex: 1; overflow-y: auto; overflow-x: visible; }

/* Header */
.books-header { display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; padding: 20px 32px 0; gap: 16px; flex-wrap: wrap; }
.books-title h1 { margin: 0 0 3px; color: #54ae44 !important; font-size: 22px; font-weight: 600; }
.books-title p  { margin: 0; color: #9aa39d; font-size: 12px; }

/* Stat Cards in Header */
.books-stat-cards {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.books-stat-card {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 40px;
  padding: 0 14px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e5ede8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  cursor: pointer;
  transition: all 160ms ease;
  user-select: none;
}

.books-stat-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
}

.books-stat-card.total {
  border-color: #dce5df;
  background: linear-gradient(135deg, #f7faf8 0%, #ffffff 100%);
}
.books-stat-card.total:hover {
  border-color: #7b9485;
}

.books-stat-card.active,
.books-stat-card.resolved,
.books-stat-card.approved {
  border-color: #d8ebd6;
  background: linear-gradient(135deg, #f7fdf7 0%, #ffffff 100%);
}
.books-stat-card.active:hover,
.books-stat-card.resolved:hover,
.books-stat-card.approved:hover {
  border-color: #54ae44;
}

.books-stat-card.pending,
.books-stat-card.progress {
  border-color: #f7e6c4;
  background: linear-gradient(135deg, #fffdf7 0%, #ffffff 100%);
}
.books-stat-card.pending:hover,
.books-stat-card.progress:hover {
  border-color: #e09612;
}

.books-stat-card.rejected {
  border-color: #fbd6d6;
  background: linear-gradient(135deg, #fffafa 0%, #ffffff 100%);
}
.books-stat-card.rejected:hover {
  border-color: #d33f3f;
}

.books-stat-card.inactive,
.books-stat-card.expired,
.books-stat-card.blocked,
.books-stat-card.open,
.books-stat-card.flagged {
  border-color: #fbd6d6;
  background: linear-gradient(135deg, #fffafa 0%, #ffffff 100%);
}
.books-stat-card.inactive:hover,
.books-stat-card.expired:hover,
.books-stat-card.blocked:hover,
.books-stat-card.open:hover,
.books-stat-card.flagged:hover {
  border-color: #d33f3f;
}

.books-stat-icon {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.books-stat-icon.total {
  background: #edf3ef;
  color: #4a6154;
}

.books-stat-icon.active,
.books-stat-icon.resolved,
.books-stat-icon.approved {
  background: #edf8eb;
  color: #54ae44;
}

.books-stat-icon.pending,
.books-stat-icon.progress {
  background: #fff4de;
  color: #d97706;
}

.books-stat-icon.rejected {
  background: #fde8e8;
  color: #dc2626;
}

.books-stat-icon.inactive,
.books-stat-icon.expired,
.books-stat-icon.blocked,
.books-stat-icon.open,
.books-stat-icon.flagged {
  background: #fde8e8;
  color: #dc2626;
}

.books-stat-info {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.books-stat-label {
  font-size: 11px;
  font-weight: 600;
  color: #64776d;
  white-space: nowrap;
}

.books-stat-val {
  font-size: 15px;
  font-weight: 700;
  color: #1e2a24;
  font-family: var(--dashboard-font);
}

.books-stat-card.total .books-stat-val {
  color: #27382f;
}

.books-stat-card.active .books-stat-val,
.books-stat-card.resolved .books-stat-val,
.books-stat-card.approved .books-stat-val {
  color: #2b7021;
}

.books-stat-card.pending .books-stat-val,
.books-stat-card.progress .books-stat-val {
  color: #b45309;
}

.books-stat-card.rejected .books-stat-val,
.books-stat-card.expired .books-stat-val,
.books-stat-card.blocked .books-stat-val,
.books-stat-card.open .books-stat-val,
.books-stat-card.flagged .books-stat-val {
  color: #b91c1c;
}

.books-stat-card.inactive .books-stat-val {
  color: #b91c1c;
}

.books-load-error { margin: 10px 32px 0; color: #9a6b13; background: #fff7e6; border: 1px solid #f1d497; border-radius: 8px; padding: 10px 12px; font-size: 12px; }

/* Tabs Row with Search */
.books-tabs-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  padding: 16px 32px 0;
  border-bottom: 1px solid #e8ecee;
  gap: 16px;
}

.books-tabs { display: flex; align-items: center; gap: 0; }
.books-tabs button { position: relative; width: auto; height: 36px; display: flex; align-items: center; gap: 6px; margin: 0 24px 0 0; padding: 0 2px; border: 0; border-radius: 0; color: #9aa39d; background: transparent; box-shadow: none; font: 600 13px var(--dashboard-font); }
.books-tabs button:hover { color: #54ae44; background: transparent; box-shadow: none; }
.books-tabs button.active { color: #1e2a24; }
.books-tabs button.active::after { content: ''; position: absolute; bottom: -1px; left: 0; right: 0; height: 2px; border-radius: 2px 2px 0 0; background: #54ae44; }
.books-tab-count { display: inline-grid; min-width: 20px; height: 20px; padding: 0 5px; place-items: center; border-radius: 10px; color: #fff; background: #c8d4ce; font-size: 10px; font-weight: 700; }
.books-tabs button.active .books-tab-count.active-count { background: #54ae44; }

.books-tabs-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.books-batch-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  animation: batchFadeIn 0.18s ease-out;
}

@keyframes batchFadeIn {
  from { opacity: 0; transform: translateY(-2px); }
  to { opacity: 1; transform: translateY(0); }
}

.books-batch-btn {
  height: 36px;
  padding: 0 16px;
  border-radius: 8px;
  font: 600 13px var(--dashboard-font);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.16s ease;
  user-select: none;
  white-space: nowrap;
}

.books-batch-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.books-batch-approve-btn {
  background: #54ae44;
  border: 1px solid #54ae44;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(84, 174, 68, 0.25);
}

.books-batch-approve-btn:hover:not(:disabled) {
  background: #469938;
  border-color: #469938;
  box-shadow: 0 4px 10px rgba(84, 174, 68, 0.35);
  transform: translateY(-1px);
}

.books-batch-reject-btn {
  background: #ffffff;
  border: 1.5px solid #fecaca;
  color: #dc2626;
}

.books-batch-reject-btn:hover:not(:disabled) {
  background: #fef2f2;
  border-color: #dc2626;
  color: #b91c1c;
  box-shadow: 0 2px 6px rgba(220, 38, 38, 0.15);
  transform: translateY(-1px);
}

.books-batch-stock-btn {
  background: #54ae44;
  border: 1px solid #54ae44;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(84, 174, 68, 0.25);
}

.books-batch-stock-btn:hover:not(:disabled) {
  background: #469938;
  border-color: #469938;
  box-shadow: 0 4px 10px rgba(84, 174, 68, 0.35);
  transform: translateY(-1px);
}

.books-search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 300px;
  max-width: 100%;
  height: 36px;
  padding: 0 14px;
  border: 1px solid #dce6e0;
  border-radius: 8px;
  color: #9aa39d;
  background: #fff;
  margin-bottom: 0;
  transition: border-color 160ms, box-shadow 160ms;
}
.books-search:focus-within {
  border-color: #54ae44;
  box-shadow: 0 0 0 3px rgba(84, 174, 68, 0.12);
}
.books-search .ui-icon { width: 15px; height: 15px; flex-shrink: 0; }
.books-search input { flex: 1; width: 100%; border: 0; outline: 0; color: #2c3a34; font: 13px var(--dashboard-font); background: transparent; }
.books-search input::placeholder { color: #b0bab3; }

/* Table */
.books-table-wrap { flex: 1; min-height: 0; overflow: hidden; padding: 0 32px; }
.books-table-scroll { width: 100%; height: 100%; overflow: auto; }
.books-table { width: 100%; min-width: 988px; border-collapse: collapse; table-layout: fixed; }
.books-table th, .books-table td { box-sizing: border-box; }
.books-table thead th { height: 44px; padding: 0 8px; color: #4a5850; background: #fff; border-bottom: 2px solid #e8ecee; font-size: 12px; font-weight: 600; white-space: nowrap; text-align: left; vertical-align: middle; overflow: hidden; text-overflow: ellipsis; }
.books-table tbody tr { height: 56px; }
.books-table tbody td { height: 56px; padding: 0 8px; border-bottom: 1px solid #f0f4f2; color: #4a5850; font-size: 13px; vertical-align: middle; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.books-table tbody tr:last-child td { border-bottom: none; }
.books-table tbody tr:hover td { background: #fafcf9; }

/* Checkbox */
.books-table input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  margin: 0;
  border: 1.5px solid #c4d4ca;
  border-radius: 4px;
  background-color: #ffffff;
  cursor: pointer;
  display: inline-block;
  vertical-align: middle;
  background-position: center;
  background-repeat: no-repeat;
  background-size: 11px 11px;
  transition: all 140ms ease;
}

.books-table input[type="checkbox"]:hover {
  border-color: #54ae44;
}

.books-table input[type="checkbox"]:checked {
  background-color: #54ae44;
  border-color: #54ae44;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M3.5 8.5L6.5 11.5L12.5 4.5' stroke='white' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
}

.books-table input[type="checkbox"]:indeterminate {
  background-color: #54ae44;
  border-color: #54ae44;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M4 8H12' stroke='white' stroke-width='2.2' stroke-linecap='round'/%3E%3C/svg%3E");
}

.books-table input[type="checkbox"]:focus-visible {
  outline: 2px solid rgba(84, 174, 68, 0.4);
  outline-offset: 1px;
}

/* Column widths */
.books-table .col-check, .books-table col.col-check { width: 36px; }
.books-table .col-sno, .books-table col.col-sno { width: 44px; }
.books-table .col-img, .books-table col.col-img { width: 60px; }
.books-table .col-name, .books-table col.col-name { width: 200px; }
.books-table .col-id, .books-table col.col-id { width: 76px; }
.books-table .col-cat, .books-table col.col-cat { width: 160px; }
.books-table .col-mrp, .books-table col.col-mrp { width: 110px; }
.books-table .col-sell, .books-table col.col-sell { width: 130px; }
.books-table .col-live, .books-table col.col-live { width: 100px; }
.books-table .col-action, .books-table col.col-action { width: 72px; }
.books-table .col-check { padding-left: 0 !important; padding-right: 0 !important; text-align: center; }
.books-table .col-sno, .books-table .col-img, .books-table .col-live, .books-table .col-action { text-align: center; }
.books-table .col-name, .books-table .col-id, .books-table .col-cat { text-align: left; }
.books-table .col-mrp, .books-table col.col-mrp { text-align: right; }
.books-table td.col-name, .books-table td.col-id, .books-table td.col-cat { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Store table uses the same shell as Books with store-specific columns */
.stores-books-table { min-width: 1040px; }
.stores-books-table .store-col-author, .stores-books-table col.store-col-author { width: 160px; }
.stores-books-table .store-col-name, .stores-books-table col.store-col-name { width: 170px; }
.stores-books-table .store-col-books, .stores-books-table col.store-col-books { width: 120px; text-align: center; }
.stores-books-table .store-col-email, .stores-books-table col.store-col-email { width: 230px; }
.stores-books-table .store-col-phone, .stores-books-table col.store-col-phone { width: 170px; }
.stores-books-table td.store-col-author,
.stores-books-table td.store-col-name,
.stores-books-table td.store-col-email,
.stores-books-table td.store-col-phone {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Authors and Vendors tables using Books design shell */
.authors-books-table { min-width: 1080px; }
.authors-books-table .col-author { width: 220px; text-align: left; }
.authors-books-table .col-publisher { width: 110px; text-align: center; }
.authors-books-table .col-contact { width: 210px; text-align: left; }
.authors-books-table .col-genre { width: 130px; text-align: left; }
.authors-books-table .col-books-cnt { width: 90px; text-align: center; }
.authors-books-table .col-date { width: 130px; text-align: left; }
.authors-books-table .col-status { width: 110px; text-align: center; }
.authors-books-table .col-action { width: 140px; text-align: center; }

.vendors-books-table { min-width: 980px; }
.vendors-books-table .col-vendor { width: 230px; text-align: left; }
.vendors-books-table .col-contact { width: 210px; text-align: left; }
.vendors-books-table .col-location { width: 170px; text-align: left; }
.vendors-books-table .col-date { width: 130px; text-align: left; }
.vendors-books-table .col-status { width: 110px; text-align: center; }
.vendors-books-table .col-action { width: 140px; text-align: center; }

.books-table .vend-identity {
  display: flex;
  align-items: center;
  gap: 10px;
}
.books-table .vend-avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}
.books-table .vend-name-wrap {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  overflow: hidden;
}
.books-table .vend-name-wrap strong {
  color: #2c3730;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.books-table .vend-name-wrap small {
  color: #98a39d;
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.books-table .vend-contact {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  overflow: hidden;
}
.books-table .vend-contact span {
  font-size: 11px;
  color: #6a7570;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.books-table .vend-contact span:first-child {
  color: #3a4640;
  font-weight: 500;
}
.books-table .author-actions-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

/* Book thumbnail */
.book-thumb { display: inline-block; width: 34px; height: 46px; border-radius: 3px; background: linear-gradient(145deg, #2b3e30, #4a6650); box-shadow: 2px 2px 4px rgba(0,0,0,0.18); }
.book-thumb-img { object-fit: cover; background: #edf3ef; }
.books-table td.col-img .book-thumb { display: block; margin: 0 auto; }

/* Live toggle */
.live-toggle { position: relative; display: inline-flex; align-items: center; width: 40px; height: 22px; margin: 0; padding: 0; border: 0; border-radius: 11px; background: #cdd5d0; cursor: pointer; transition: background 200ms; box-shadow: none; }
.live-toggle:hover { box-shadow: none; }
.live-toggle.on { background: #54ae44; }
.live-toggle-thumb { position: absolute; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.18); transition: transform 200ms; }
.live-toggle.on .live-toggle-thumb { transform: translateX(18px); }

/* Action cell */
.books-action-cell { position: relative; display: flex; width: 100%; height: 100%; align-items: center; justify-content: center; }
.books-more-btn { width: 34px; height: 34px; display: grid; place-items: center; margin: 0; border: 1px solid #e4eae6; border-radius: 8px; color: #6a7a72; background: #fff; font-size: 18px; letter-spacing: 1px; line-height: 1; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.books-more-btn:hover, .books-more-btn.active { border-color: #c8d8cc; background: #f4f8f5; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }

.books-action-menu {
  position: fixed;
  z-index: 9999;
  min-width: 114px;
  width: 124px;
  padding: 6px;
  border: 1px solid #e5ede7;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.05);
}

.books-action-menu::before {
  content: "";
  position: absolute;
  top: -5px;
  left: 50%;
  transform: translateX(-50%) rotate(45deg);
  width: 8px;
  height: 8px;
  background: #ffffff;
  border-top: 1px solid #e5ede7;
  border-left: 1px solid #e5ede7;
}

.books-action-menu button {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  height: 34px;
  margin: 0;
  padding: 0 10px;
  border: none !important;
  outline: none;
  border-radius: 6px;
  color: #2a3530;
  background: transparent;
  font: 600 13px var(--dashboard-font);
  text-align: left;
  box-shadow: none;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.books-action-menu button svg { width: 15px; height: 15px; flex-shrink: 0; color: #4a5e54; }
.books-action-menu button:hover { background: #f4f8f5; box-shadow: none; }
.books-action-menu button:hover svg { color: #54ae44; }
.books-action-menu button + button { margin-top: 2px; }

/* divider before delete */
.books-action-menu button.books-action-delete {
  margin-top: 4px;
  padding-top: 0;
  border: none !important;
  border-radius: 6px;
  color: #c0392b;
}
.books-action-menu button.books-action-delete svg { color: #c0392b; }
.books-action-menu button.books-action-delete:hover { background: #fdf0ef; box-shadow: none; }
.books-action-menu button.books-action-delete:hover svg { color: #c0392b; }

/* Empty row */
.books-empty { text-align: center; color: #9aa39d; font-size: 13px; padding: 40px 0 !important; }

/* Footer */
.books-footer { display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; padding: 14px 32px; border-top: 1px solid #e8ecee; background: #fff; }
.books-showing { color: #7a8a82; font-size: 12px; }
.books-pagination { display: flex; align-items: center; gap: 4px; }
.books-page-size-label { color: #7a8a82; font-size: 12px; }
.books-page-size { height: 30px; padding: 0 8px; border: 1px solid #dce6e0; border-radius: 6px; outline: 0; color: #2c3a34; background: #fff; font: 12px var(--dashboard-font); }
.books-pg-btn { width: auto; min-width: 32px; height: 32px; display: grid; place-items: center; margin: 0; padding: 0 8px; border: 1px solid #e0e8e4; border-radius: 6px; color: #4a5850; background: #fff; font: 600 12px var(--dashboard-font); }
.books-pg-btn:hover:not(:disabled) { background: #f4f8f5; box-shadow: none; }
.books-pg-btn.current { border-color: #54ae44; background: #54ae44; color: #fff; }
.books-pg-btn.current:hover { background: #47973a; box-shadow: none; }
.books-pg-btn:disabled { opacity: 0.35; cursor: default; }

.books-pg-btn.books-pg-next {
  background: #54ae44;
  border-color: #54ae44;
  color: #ffffff;
  font-weight: 600;
  padding: 0 14px;
  cursor: pointer;
}
.books-pg-btn.books-pg-next:hover:not(:disabled) {
  background: #47973a;
  border-color: #47973a;
  box-shadow: 0 2px 8px rgba(84, 174, 68, 0.25);
}
.books-pg-btn.books-pg-next:disabled {
  background: #54ae44;
  border-color: #54ae44;
  color: #ffffff;
  opacity: 1;
  cursor: not-allowed;
}

/* FAB */
.books-fab { position: fixed; right: 28px; bottom: 28px; z-index: 20; width: 48px; height: 48px; display: grid; place-items: center; margin: 0; padding: 0; border: 0; border-radius: 50%; background: #54ae44; color: #fff; font-size: 24px; line-height: 1; box-shadow: 0 4px 14px rgba(84,174,68,0.40); }
.books-fab:hover { background: #47973a; }

/* Modals */
.bmodal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100000;
}

.bmodal {
  background: #fff;
  border-radius: 12px;
  width: 440px;
  max-width: 90vw;
  box-shadow: 0 10px 40px rgba(0,0,0,0.2);
  display: flex;
  flex-direction: column;
}

.bmodal.bmodal-sm { width: 360px; }

.bmodal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid #eef2ef;
}
.bmodal-header h2 { margin: 0; font-size: 18px; color: #1f2924; font-weight: 600; }
.bmodal-close { background: none; border: none; padding: 4px; cursor: pointer; color: #8a968f; display: flex; width: auto; height: auto; margin: 0; }
.bmodal-close:hover { color: #1f2924; }
.bmodal-close svg { width: 20px; height: 20px; }

.bmodal-body { padding: 24px; }
.bmodal-book-cover { display: flex; justify-content: center; margin-bottom: 20px; }
.bmodal-book-cover .book-thumb { width: 80px; height: 110px; border-radius: 6px; }
.bmodal-book-title { text-align: center; margin: 0 0 24px; font-size: 20px; color: #1f2924; }

.bmodal-rows { display: flex; flex-direction: column; gap: 14px; }
.bmodal-row { display: flex; justify-content: space-between; align-items: center; font-size: 14px; }
.bmodal-label { color: #6a7a72; }
.bmodal-value { color: #1f2924; font-weight: 600; }
.bmodal-value.status-active { color: #54ae44; }
.bmodal-value.status-pending { color: #f39c12; }
.bmodal-value.status-rejected { color: #c0392b; }

.bmodal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid #eef2ef;
  background: #fafcfb;
  border-radius: 0 0 12px 12px;
}

.bmodal-btn-close {
  background: #fff;
  border: 1px solid #dce5df;
  color: #4a5e54;
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  width: auto; height: auto; margin: 0;
}
.bmodal-btn-close:hover { background: #f0f4f1; }

.bmodal-btn-save {
  background: #54ae44;
  border: none;
  color: #fff;
  padding: 8px 18px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  width: auto; height: auto; margin: 0;
}
.bmodal-btn-save:hover { background: #459a35; }

.bmodal-btn-delete {
  background: #c0392b;
  border: none;
  color: #fff;
  padding: 8px 18px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  width: auto; height: auto; margin: 0;
}
.bmodal-btn-delete:hover { background: #a93226; }

.bmodal-edit-body { padding: 24px; }
.bmodal-edit-grid { display: grid; gap: 16px; }
.bmodal-edit-field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: #4a5e54; font-weight: 500; }
.bmodal-edit-field input, .bmodal-edit-field select {
  height: 38px;
  border: 1px solid #dce5df;
  border-radius: 6px;
  padding: 0 12px;
  font-size: 14px;
  color: #1f2924;
  outline: none;
}
.bmodal-edit-field input:focus, .bmodal-edit-field select:focus { border-color: #54ae44; }
.bmodal-edit-field input:disabled { background: #f4f8f5; color: #8a968f; cursor: not-allowed; }

.bmodal-delete-body { text-align: center; }
.bmodal-delete-icon {
  width: 56px;
  height: 56px;
  background: #fde8e8;
  color: #e02424;
  margin: 0 auto 16px;
  border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
}
.bmodal-delete-icon svg { width: 32px; height: 32px; }
.bmodal-delete-body p { margin: 0; color: #4a5e54; font-size: 15px; line-height: 1.5; }

/* Stock Update Modal */
.bmodal.bmodal-stock {
  width: 520px;
  max-width: 92vw;
  max-height: 90vh;
}

.bmodal-stock-body {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
}

.bmodal-stock-header-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.bmodal-stock-count-badge {
  font-size: 12px;
  font-weight: 700;
  color: #54ae44;
  background: #f0fdf4;
  padding: 3px 10px;
  border-radius: 12px;
  border: 1px solid #dcfce7;
}

.bmodal-stock-select-all-btn {
  background: transparent;
  border: none;
  color: #54ae44;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 6px;
  text-decoration: underline;
}

.bmodal-stock-select-all-btn:hover {
  color: #469938;
}

.bmodal-stock-books-list {
  max-height: 200px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-right: 4px;
}

.bmodal-stock-books-list::-webkit-scrollbar {
  width: 5px;
}

.bmodal-stock-books-list::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

.bmodal-stock-book-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  border: 1.5px solid #e5ede7;
  border-radius: 9px;
  cursor: pointer;
  background: #ffffff;
  transition: all 0.16s ease;
  user-select: none;
  gap: 10px;
}

.bmodal-stock-book-card:hover {
  border-color: #54ae44;
  background: #fcfdfc;
}

.bmodal-stock-book-card.selected {
  border-color: #54ae44;
  background: #f0fdf4;
}

.bmodal-stock-card-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.bmodal-stock-card-checkbox {
  width: 18px;
  height: 18px;
  border: 1.5px solid #c4d4ca;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.15s ease;
}

.bmodal-stock-book-card.selected .bmodal-stock-card-checkbox {
  background: #54ae44;
  border-color: #54ae44;
}

.bmodal-stock-card-thumb {
  width: 32px;
  height: 44px;
  border-radius: 4px;
  object-fit: cover;
  flex-shrink: 0;
  background: #eef2ef;
}

.bmodal-stock-card-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;
}

.bmodal-stock-card-title {
  font-size: 13px;
  font-weight: 600;
  color: #1f2924;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bmodal-stock-card-sub {
  font-size: 11px;
  color: #7a8a82;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bmodal-stock-curr-badge {
  font-size: 11.5px;
  font-weight: 600;
  color: #3b5043;
  background: #edf5f0;
  padding: 3px 8px;
  border-radius: 6px;
  white-space: nowrap;
  flex-shrink: 0;
}

/* Inline Separate Stock Field for each book in Stock Modal */
.bmodal-stock-field-inline {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.bmodal-stock-inline-label {
  font-size: 12px;
  font-weight: 700;
  color: #3d4f45;
  user-select: none;
}

.bmodal-stock-stepper-wrap {
  display: inline-flex;
  align-items: center;
  border: 1.5px solid #dce5df;
  border-radius: 8px;
  background: #ffffff;
  overflow: hidden;
  height: 38px;
  box-sizing: border-box;
  transition: all 0.16s ease;
}

.bmodal-stock-stepper-wrap:focus-within {
  border-color: #54ae44;
  box-shadow: 0 0 0 2.5px rgba(84, 174, 68, 0.18);
}

.bmodal-stock-stepper-wrap.disabled {
  background: #f4f8f5;
  border-color: #e5ede7;
  opacity: 0.55;
}

.bmodal-stock-step-btn {
  width: 30px;
  height: 36px;
  display: grid;
  place-items: center;
  background: #f7faf8;
  border: none;
  color: #3b5043;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  user-select: none;
  transition: all 0.12s ease;
  line-height: 1;
  padding: 0;
  margin: 0;
}

.bmodal-stock-step-btn:hover:not(:disabled) {
  background: #e8f5e7;
  color: #54ae44;
}

.bmodal-stock-step-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.bmodal-stock-inline-input {
  width: 68px;
  height: 36px;
  border: none;
  outline: none;
  text-align: center;
  font-size: 14.5px;
  font-weight: 700;
  color: #1f2924;
  background: transparent;
  padding: 0 4px;
  font-family: inherit;
  box-sizing: border-box;
}

.bmodal-stock-inline-input:focus {
  color: #54ae44;
}

.bmodal-stock-inline-input:disabled {
  cursor: not-allowed;
  color: #8a968f;
}

.bmodal-stock-inline-input::-webkit-outer-spin-button,
.bmodal-stock-inline-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.bmodal-stock-inline-input[type=number] {
  -moz-appearance: textfield;
}

.bmodal-stock-bulk-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  background: #f8faf9;
  border: 1px dashed #c8d8cc;
  border-radius: 8px;
  margin-top: 4px;
}

.bmodal-stock-bulk-left {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #4a5e54;
}

.bmodal-stock-bulk-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bmodal-stock-bulk-input {
  width: 68px;
  height: 32px;
  border: 1px solid #dce5df;
  border-radius: 6px;
  text-align: center;
  font-size: 13px;
  font-weight: 600;
  color: #1f2924;
  background: #ffffff;
  outline: none;
  padding: 0 4px;
  box-sizing: border-box;
}

.bmodal-stock-bulk-input:focus {
  border-color: #54ae44;
}

.bmodal-stock-bulk-apply-btn {
  height: 32px;
  padding: 0 14px;
  border-radius: 6px;
  border: 1px solid #54ae44;
  background: #54ae44;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.bmodal-stock-bulk-apply-btn:hover:not(:disabled) {
  background: #469938;
}

.bmodal-stock-bulk-apply-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.bmodal-stock-error {
  color: #dc2626;
  background: #fef2f2;
  border: 1px solid #fecaca;
  padding: 7px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

@media (max-width: 700px) {
  .books-page { inset: 58px 0 0 55px; }
  .books-header { padding: 16px 14px 0; flex-direction: column; gap: 12px; }
  .books-header-actions { width: 100%; }
  .books-search { flex: 1; }
  .books-tabs { padding: 12px 14px 0; }
  .books-table-wrap { padding: 0 14px; }
  .books-footer { padding: 12px 14px; flex-direction: column; gap: 10px; }
}
`

export default function BooksPage({ onNavigateToUpload }) {
  const [tab, setTab]         = useState('all')
  const [query, setQuery]     = useState('')
  const [books, setBooks]     = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [pageSize, setPageSize] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedIds, setSelectedIds] = useState([])
  const [viewBook, setViewBook]   = useState(null)
  const [editBook, setEditBook]   = useState(null)
  const [deleteBook, setDeleteBook] = useState(null)
  const [isStockModalOpen, setIsStockModalOpen] = useState(false)

  const handleView = (book) => {
    if (onNavigateToUpload) {
      onNavigateToUpload(book, 'view')
    } else {
      setViewBook(book)
    }
  }

  const handleEdit = (book) => {
    if (onNavigateToUpload) {
      onNavigateToUpload(book, 'edit')
    } else {
      setEditBook(book)
    }
  }

  useEffect(() => {
    let ignore = false
    const loadBooks = async () => {
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from('books')
          .select('*')
          .order('created_at', { ascending: false })
        if (error) throw new Error(error.message || 'Unable to load uploaded books')
        if (!ignore && Array.isArray(data)) {
          setBooks(data.map(mapApiBookToAdminBook))
          setLoadError('')
        }
      } catch (error) {
        if (!ignore) {
          setBooks([])
          setLoadError(error.message)
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    loadBooks()
    return () => { ignore = true }
  }, [])

  const counts = {
    total:     books.length,
    active:    books.filter(b => b.status === 'active').length,
    pending:   books.filter(b => b.status === 'pending').length,
    scheduled: books.filter(b => b.status === 'scheduled').length,
    rejected:  books.filter(b => b.status === 'rejected').length,
  }

  const filtered = books
    .filter(b => (tab === 'all' ? true : b.status === tab))
    .filter(b => {
      const q = query.toLowerCase()
      return (
        b.name.toLowerCase().includes(q) ||
        String(b.id || '').toLowerCase().includes(q) ||
        String(b.bookId || '').toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        String(b.author || '').toLowerCase().includes(q)
      )
    })

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize)

  const isAllSelected = paginated.length > 0 && paginated.every(item => selectedIds.includes(item.id))

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(prev => prev.filter(id => !paginated.some(item => item.id === id)))
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...paginated.map(item => item.id)])))
    }
  }

  const toggleSelect = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const updateBook = async (book, updates) => {
    const optimisticBook = mapApiBookToAdminBook({ ...book, ...updates })
    setBooks(prev => prev.map(b => b.id === book.id ? optimisticBook : b))
    try {
      const dbUpdates = { ...updates }
      if (dbUpdates.bookStock !== undefined) {
        dbUpdates.book_stock = String(dbUpdates.bookStock)
        delete dbUpdates.bookStock
      }
      const { data, error } = await supabase
        .from('books')
        .update(dbUpdates)
        .eq('id', book.id)
        .select()
        .single()
      if (error || !data) throw new Error(error?.message || 'Unable to update book')
      const savedBook = mapApiBookToAdminBook(data)
      setBooks(prev => prev.map(b => b.id === book.id ? savedBook : b))
      if (savedBook.status === 'active' && tab !== 'all') { setTab('active'); setCurrentPage(1) }
    } catch (error) {
      setBooks(prev => prev.map(b => b.id === book.id ? book : b))
      alert('Failed to update book: ' + error.message)
    }
  }

  const toggleLive = (book) => updateBook(book, !book.live ? { live: true, status: 'active' } : { live: false })
  const handleApproveBook = (book) => updateBook(book, { status: 'active', live: true, approved: true })
  const handleRejectBook  = (book) => updateBook(book, { status: 'rejected', live: false, approved: false })
  const handleSaveEdit = (updated) => {
    updateBook(updated, {
      title: updated.name,
      category: updated.category,
      price: updated.price,
      status: updated.status,
      stock: Number(updated.stock !== undefined ? updated.stock : (updated.bookStock || 0)),
      bookStock: String(updated.stock !== undefined ? updated.stock : (updated.bookStock || 0)),
    })
    setEditBook(null)
  }
  const handleConfirmDelete = async (id) => {
    await supabase.from('books').delete().eq('id', id)
    setBooks(prev => prev.filter(b => b.id !== id))
    setDeleteBook(null)
  }
  const changeTab = (t) => { setTab(t); setCurrentPage(1); setSelectedIds([]) }
  const changeQuery = (e) => { setQuery(e.target.value); setCurrentPage(1) }

  const [isBatchProcessing, setIsBatchProcessing] = useState(false)

  const handleBatchApprove = async () => {
    if (!selectedIds.length || isBatchProcessing) return
    setIsBatchProcessing(true)
    const idsToUpdate = [...selectedIds]

    setBooks(prev => prev.map(b => idsToUpdate.includes(b.id) ? { ...b, status: 'active', live: true, approved: true } : b))

    try {
      await supabase
        .from('books')
        .update({ status: 'active', live: true, approved: true })
        .in('id', idsToUpdate)
      setSelectedIds([])
    } catch (error) {
      console.error('Batch approve error:', error)
    } finally {
      setIsBatchProcessing(false)
    }
  }

  const handleBatchReject = async () => {
    if (!selectedIds.length || isBatchProcessing) return
    setIsBatchProcessing(true)
    const idsToUpdate = [...selectedIds]

    setBooks(prev => prev.map(b => idsToUpdate.includes(b.id) ? { ...b, status: 'rejected', live: false, approved: false } : b))

    try {
      await supabase
        .from('books')
        .update({ status: 'rejected', live: false, approved: false })
        .in('id', idsToUpdate)
      setSelectedIds([])
    } catch (error) {
      console.error('Batch reject error:', error)
    } finally {
      setIsBatchProcessing(false)
    }
  }

  const handleBatchUpdateStock = async (stockMap) => {
    const targetIds = Object.keys(stockMap)
    if (!targetIds.length || isBatchProcessing) return
    setIsBatchProcessing(true)

    const items = targetIds.map(id => ({
      id,
      stock: Number(stockMap[id] || 0),
      bookStock: String(stockMap[id] || 0),
    }))

    setBooks(prev => prev.map(b => {
      if (stockMap[b.id] !== undefined) {
        const val = Number(stockMap[b.id] || 0)
        return { ...b, stock: val, bookStock: String(val) }
      }
      return b
    }))

    try {
      await Promise.all(
        items.map(item =>
          supabase
            .from('books')
            .update({ stock: item.stock, book_stock: item.bookStock })
            .eq('id', item.id)
        )
      )
      setSelectedIds([])
      setIsStockModalOpen(false)
    } catch (error) {
      console.error('Batch stock update error:', error)
      setSelectedIds([])
      setIsStockModalOpen(false)
    } finally {
      setIsBatchProcessing(false)
    }
  }

  return (
    <section className="books-page">
      <style dangerouslySetInnerHTML={{ __html: BOOKS_PAGE_CSS }} />
      {viewBook && <BookViewModal book={viewBook} onClose={() => setViewBook(null)} />}
      {editBook && <BookEditModal book={editBook} onClose={() => setEditBook(null)} onSave={handleSaveEdit} />}
      {deleteBook && <BookDeleteModal book={deleteBook} onClose={() => setDeleteBook(null)} onConfirm={handleConfirmDelete} />}
      {isStockModalOpen && (
        <BookStockModal
          books={books.filter(b => selectedIds.includes(b.id))}
          allActiveBooks={books.filter(b => b.status === 'active')}
          initialSelectedIds={selectedIds}
          onClose={() => setIsStockModalOpen(false)}
          onSave={handleBatchUpdateStock}
        />
      )}

      <div className="books-header">
        <div className="books-title">
          <h1>Books</h1>
          <p>List of Books</p>
        </div>

        <div className="books-stat-cards">
          <div className="books-stat-card total" onClick={() => changeTab('all')} title="Total Books">
            <div className="books-stat-icon total">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Total Books</span>
              <strong className="books-stat-val">{counts.total}</strong>
            </div>
          </div>

          <div className="books-stat-card active" onClick={() => changeTab('active')} title="Active Books">
            <div className="books-stat-icon active">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Active</span>
              <strong className="books-stat-val">{counts.active}</strong>
            </div>
          </div>

          <div className="books-stat-card pending" onClick={() => changeTab('pending')} title="Pending Books">
            <div className="books-stat-icon pending">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Pending</span>
              <strong className="books-stat-val">{counts.pending}</strong>
            </div>
          </div>

          <div className="books-stat-card rejected" onClick={() => changeTab('rejected')} title="Rejected Books">
            <div className="books-stat-icon rejected">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            </div>
            <div className="books-stat-info">
              <span className="books-stat-label">Rejected</span>
              <strong className="books-stat-val">{counts.rejected}</strong>
            </div>
          </div>
        </div>
      </div>

      {loadError && <p className="books-load-error">Error loading books: {loadError}</p>}

      <div className="books-tabs-row">
        <div className="books-tabs">
          <button className={tab === 'all'       ? 'active' : ''} onClick={() => changeTab('all')}>
            All <span className={`books-tab-count ${tab === 'all' ? 'active-count' : ''}`}>{counts.total}</span>
          </button>
          <button className={tab === 'active'    ? 'active' : ''} onClick={() => changeTab('active')}>
            Active <span className={`books-tab-count ${tab === 'active' ? 'active-count' : ''}`}>{counts.active}</span>
          </button>
          <button className={tab === 'pending'   ? 'active' : ''} onClick={() => changeTab('pending')}>
            Pending <span className={`books-tab-count ${tab === 'pending' ? 'active-count' : ''}`}>{counts.pending}</span>
          </button>
          <button className={tab === 'scheduled' ? 'active' : ''} onClick={() => changeTab('scheduled')}>
            Scheduled <span className={`books-tab-count ${tab === 'scheduled' ? 'active-count' : ''}`}>{counts.scheduled}</span>
          </button>
          <button className={tab === 'rejected'  ? 'active' : ''} onClick={() => changeTab('rejected')}>
            Rejected <span className={`books-tab-count ${tab === 'rejected' ? 'active-count' : ''}`}>{counts.rejected}</span>
          </button>
        </div>

        <div className="books-tabs-actions">
          {selectedIds.length > 0 && (
            <div className="books-batch-actions">
              {tab === 'active' ? (
                <button
                  type="button"
                  className="books-batch-btn books-batch-stock-btn"
                  onClick={() => setIsStockModalOpen(true)}
                  disabled={isBatchProcessing}
                  title={`Update stock for ${selectedIds.length} selected book${selectedIds.length > 1 ? 's' : ''}`}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                    <line x1="12" y1="22.08" x2="12" y2="12" />
                  </svg>
                  Update Stock
                </button>
              ) : tab === 'rejected' ? (
                <button
                  type="button"
                  className="books-batch-btn books-batch-approve-btn"
                  onClick={handleBatchApprove}
                  disabled={isBatchProcessing}
                  title={`Approve again ${selectedIds.length} selected book${selectedIds.length > 1 ? 's' : ''}`}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Approve Again
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="books-batch-btn books-batch-approve-btn"
                    onClick={handleBatchApprove}
                    disabled={isBatchProcessing}
                    title={`Approve ${selectedIds.length} selected book${selectedIds.length > 1 ? 's' : ''}`}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Approve
                  </button>

                  <button
                    type="button"
                    className="books-batch-btn books-batch-reject-btn"
                    onClick={handleBatchReject}
                    disabled={isBatchProcessing}
                    title={`Reject ${selectedIds.length} selected book${selectedIds.length > 1 ? 's' : ''}`}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Reject
                  </button>
                </>
              )}
            </div>
          )}

          <label className="books-search">
            <Icon name="search" />
            <input value={query} onChange={changeQuery} placeholder="Search" />
          </label>
        </div>
      </div>

      <div className="books-table-wrap">
        <div className="books-table-scroll">
          <table className="books-table">
            <colgroup>
              <col className="col-check" /><col className="col-sno" /><col className="col-img" />
              <col className="col-name" /><col className="col-id" /><col className="col-cat" />
              <col className="col-mrp" /><col className="col-sell" /><col className="col-live" /><col className="col-action" />
            </colgroup>
            <thead>
              <tr>
                <th className="col-check">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all books"
                  />
                </th>
                <th className="col-sno">S No</th>
                <th className="col-img">Image</th>
                <th className="col-name">Book Name</th>
                <th className="col-id">Book ID</th>
                <th className="col-cat">Category</th>
                <th className="col-mrp">MRP Price (₹)</th>
                <th className="col-sell">Selling Price (₹)</th>
                <th className="col-live">Available</th>
                <th className="col-action">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={10} className="books-empty">Loading books…</td></tr>}
              {!loading && paginated.length === 0 && <tr><td colSpan={10} className="books-empty">No books found.</td></tr>}
              {!loading && paginated.map((book, i) => {
                const sno = (safeCurrentPage - 1) * pageSize + i + 1
                return (
                  <tr key={book.id}>
                    <td className="col-check">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(book.id)}
                        onChange={() => toggleSelect(book.id)}
                        aria-label={`Select ${book.name}`}
                      />
                    </td>
                    <td className="col-sno">{sno}</td>
                    <td className="col-img">
                      {book.image ? <img src={book.image} alt="" className="book-thumb book-thumb-img" /> : <span className="book-thumb" />}
                    </td>
                    <td className="col-name">{book.name}</td>
                    <td className="col-id">{book.bookId || '—'}</td>
                    <td className="col-cat">{book.category}</td>
                    <td className="col-mrp">{book.mrp}</td>
                    <td className="col-sell">{book.price}</td>
                    <td className="col-live"><LiveToggle on={book.live} onChange={() => toggleLive(book)} /></td>
                    <td className="col-action">
                      <BookActionMenu book={book} onView={handleView} onEdit={handleEdit} onApprove={handleApproveBook} onReject={handleRejectBook} onDelete={setDeleteBook} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="books-footer">
        <span className="books-showing">
          Showing {filtered.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to {Math.min(safeCurrentPage * pageSize, filtered.length)} of {filtered.length} entries
        </span>
        <div className="books-pagination">
          <span className="books-page-size-label">Show</span>
          <select className="books-page-size" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1) }}>
            {[5, 10, 20].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="books-page-size-label">entries</span>
          <button className="books-pg-btn" type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>‹</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button key={p} type="button" className={`books-pg-btn ${p === safeCurrentPage ? 'current' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
          ))}
          <button className="books-pg-btn books-pg-next" type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next ›</button>
        </div>
      </div>
    </section>
  )
}
