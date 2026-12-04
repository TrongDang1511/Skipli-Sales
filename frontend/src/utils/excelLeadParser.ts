/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/utils/excelLeadParser.ts
 * PHÂN LOẠI: UTILITY (SHEETJS EXCEL PARSER & TEMPLATE GENERATOR)
 * VAI TRÒ: Đọc File .xlsx/.csv Thành Mảng Lead Chuẩn & Tạo File Mẫu Tải Xuống
 * ==============================================================================
 */

import * as XLSX from 'xlsx';
import { CreateLeadInput, Lead, LEAD_STATUS_CONFIG } from '../types/lead.types';
import { getLocalDateString } from '../lib/utils';
import { formatReviewDisplay, parseUsReviewRating } from './review';

export interface ParsedExcelRow {
  rowNumber: number;
  data: CreateLeadInput;
  localError?: string;
}

export const extractDigits = (raw: string): string => {
  const digits = (raw || '').replace(/\D/g, '');
  return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
};

// Chuẩn hóa tên cột (bỏ dấu tiếng Việt + ký tự đặc biệt để nhận cả "Tên quán", "Restaurant Name"...)
const normalizeKey = (k: string): string =>
  k
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '');

const pickField = (row: Record<string, unknown>, aliases: string[]): string => {
  for (const [key, val] of Object.entries(row)) {
    if (aliases.includes(normalizeKey(key)) && val !== undefined && val !== null) {
      return String(val).trim();
    }
  }
  return '';
};

export async function parseLeadsExcelFile(file: File): Promise<ParsedExcelRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

  // Bỏ qua các dòng trống hoàn toàn ở cuối file Excel
  const nonEmptyRows = rawRows
    .map((raw, idx) => ({ raw, rowNumber: idx + 2 }))
    .filter(({ raw }) => Object.values(raw).some((v) => String(v ?? '').trim() !== ''));

  return nonEmptyRows.map(({ raw, rowNumber }) => {
    const restaurantName = pickField(raw, [
      'restaurantname',
      'name',
      'tenquan',
      'tennhahang',
      'restaurant',
    ]);
    const state = pickField(raw, ['state', 'bang', 'mabang']).toUpperCase().slice(0, 2);
    const hotline = pickField(raw, ['hotline', 'phone', 'sdt', 'sodienthoai', 'phonenumber']);

    const data: CreateLeadInput = {
      restaurantName,
      state,
      hotline,
      address: pickField(raw, ['address', 'diachi']),
      ownerName: pickField(raw, ['ownername', 'owner', 'chuquan', 'tenchuquan']),
      ownerPhone: pickField(raw, ['ownerphone', 'sdtchuquan']),
      ownerEmail: pickField(raw, ['owneremail', 'email']),
      ownerFacebookUrl: pickField(raw, ['ownerfacebookurl', 'ownerfacebook', 'ownerfb', 'fbchuquan']),
      websiteUrl: pickField(raw, ['websiteurl', 'website', 'web', 'trangweb']),
      googleMapsUrl: pickField(raw, ['googlemapsurl', 'googlemaps', 'maps']),
      facebookUrl: pickField(raw, ['facebookurl', 'facebook', 'fb']),
      posSystem: pickField(raw, ['possystem', 'pos', 'system']) || 'Checking...',
      reviewRating: parseUsReviewRating(pickField(raw, ['reviewrating', 'rating', 'star', 'sao'])),
      reviewCount: Number.parseInt(pickField(raw, ['reviewcount', 'review', 'reviews']) || '0', 10) || 0,
      saleNote: pickField(raw, ['salenote', 'note', 'ghichu']),
    };

    let localError: string | undefined;
    if (!restaurantName || restaurantName.length < 2) {
      localError = 'Thiếu tên nhà hàng (>= 2 ký tự)';
    } else if (state.length !== 2) {
      localError = 'Mã bang phải đúng 2 ký tự (VD: CA, TX)';
    } else if (extractDigits(hotline).length < 10) {
      localError = 'Hotline phải đủ 10 chữ số';
    }

    return { rowNumber, data, localError };
  });
}

export function downloadLeadImportTemplate(): void {
  const sample = [
    {
      restaurantName: 'Pho Saigon 168',
      state: 'CA',
      hotline: '(408) 555-0199',
      ownerName: 'Nguyen Van A',
      ownerPhone: '',
      ownerEmail: '',
      ownerFacebookUrl: '',
      websiteUrl: '',
      googleMapsUrl: '',
      facebookUrl: '',
      posSystem: 'Checking...',
      reviewRating: 4.7,
      reviewCount: 18,
      saleNote: 'Khách tiềm năng khu vực San Jose',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Leads_Template');
  XLSX.writeFile(wb, 'Skipli_Leads_Import_Template.xlsx');
}

/**
 * Xuất danh sách Lead hiện tại ra file Excel (.xlsx) chuẩn 17 cột mới
 */
export function exportLeadsToExcel(leads: Lead[], fileNamePrefix = 'Skipli_Leads'): void {
  const rows = leads.map((lead, idx) => ({
    STT: idx + 1,
    'Lead ID': lead.leadCustomId,
    'Business Name': lead.restaurantName,
    Address: lead.address || '',
    State: lead.state,
    Status: LEAD_STATUS_CONFIG[lead.status]?.label || lead.status,
    Hotline: lead.hotline,
    'Owner Name': lead.ownerName || '',
    'Owner Phone': lead.ownerPhone || '',
    Email: lead.ownerEmail || '',
    'Owner Facebook': lead.ownerFacebookUrl || '',
    Website: lead.websiteUrl || '',
    'Google Maps': lead.googleMapsUrl || '',
    Facebook: lead.facebookUrl || '',
    'Review #': formatReviewDisplay(lead.reviewRating, lead.reviewCount),
    'Review Updated': lead.reviewUpdatedAt || '',
    'POS / System': lead.posSystem || 'Checking...',
    'AI Evaluation / Research Note': lead.aiEvaluation || '',
    'Sale Note': lead.latestNote || '',
    'Next Call Date': lead.nextCallDate || '',
    'Created Date': lead.createdAt ? lead.createdAt.slice(0, 10) : '',
    'Phụ Trách': lead.assignedName || 'Chưa phân công',
    'Doanh Thu Deal ($)': lead.dealValue ?? 0,
    'Lý Do Lost': lead.lostReason || '',
    'Ghi Chú Mới Nhất': lead.latestNote || '',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 28 },
    { wch: 8 },
    { wch: 16 },
    { wch: 26 },
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 24 },
    { wch: 15 },
    { wch: 20 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 26 },
    { wch: 36 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Leads');
  XLSX.writeFile(wb, `${fileNamePrefix}_${getLocalDateString()}.xlsx`);
}
