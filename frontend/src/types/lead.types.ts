/**
 * ==============================================================================
 * DỰ ÁN: SKIPLI SALES INTERNAL CRM
 * FILE: frontend/src/types/lead.types.ts
 * PHÂN LOẠI: TYPE DEFINITION & CONSTANTS (SINGLE SOURCE OF TRUTH)
 * VAI TRÒ: Đồng Bộ 100% Type Khớp Backend, Quản Lý 7 Trạng Thái, Metadata & Danh Mục Mỹ
 * ==============================================================================
 */

// 1. 7 TRẠNG THÁI CHUẨN MỰC CỦA HỆ THỐNG   BÁN HÀNG
export type LeadStatus =
  | 'NEW'              // Mới tạo, chưa gọi tiếp cận (Mặc định)
  | 'CALLING'          // Đang trong quy trình gọi tiếp cận
  | 'LOW_INTERESTED'   // Khách quan tâm thấp (cần nuôi dưỡng thêm)
  | 'HIGH_INTERESTED'  // Khách quan tâm cao (tiềm năng lớn, hỏi giá/tính năng)
  | 'HOT_LEAD'         // Khách hàng tiềm năng cao (70-80%, ưu tiên chốt ngay)
  | 'WON'              // Đã ký hợp đồng thành công (ghi nhận dealValue)
  | 'LOST';            // Thất bại / Deal hỏng (ghi nhận lostReason)

// 2. NHÓM TRẠNG THÁI BẮT BUỘC PHẢI CÓ LỊCH HẸN GỌI LẠI (NEXT CALL DATE >= TODAY)
export const FOLLOW_UP_STATUSES: LeadStatus[] = [
  'CALLING',
  'LOW_INTERESTED',
  'HIGH_INTERESTED',
  'HOT_LEAD',
];

// 2.1 CẤU HÌNH BỘ LỌC 7 TRẠNG THÁI TÁCH RỜI KIỂU GOOGLE SHEET
export type LeadStatusFilterKey = 'ALL' | LeadStatus;
export type LeadStatusCounts = Record<LeadStatusFilterKey, number>;

export const LEAD_STATUS_FILTER_TABS: Array<{
  key: LeadStatusFilterKey;
  label: string;
  dotClass: string;
  noteBgClass: string;
  activeBadgeClass: string;
}> = [
  { key: 'ALL', label: 'Tất cả', dotClass: 'bg-slate-400', noteBgClass: 'bg-slate-100/80 border-slate-200/80 text-slate-700 hover:bg-slate-100', activeBadgeClass: 'bg-slate-200 text-slate-800' },
  { key: 'NEW', label: 'New (Never Called)', dotClass: 'bg-slate-500', noteBgClass: 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200/70', activeBadgeClass: 'bg-slate-300 text-slate-900' },
  { key: 'CALLING', label: 'Calling', dotClass: 'bg-blue-600', noteBgClass: 'bg-blue-50 border-blue-300 text-blue-800 hover:bg-blue-100/70', activeBadgeClass: 'bg-blue-600 text-white' },
  { key: 'LOW_INTERESTED', label: 'Low Interest', dotClass: 'bg-yellow-400', noteBgClass: 'bg-yellow-50 border-yellow-300 text-yellow-900 hover:bg-yellow-100/70', activeBadgeClass: 'bg-yellow-400 text-yellow-950' },
  { key: 'HIGH_INTERESTED', label: 'High Interest', dotClass: 'bg-purple-600', noteBgClass: 'bg-purple-50 border-purple-300 text-purple-800 hover:bg-purple-100/70', activeBadgeClass: 'bg-purple-600 text-white' },
  { key: 'HOT_LEAD', label: 'Hot Leads', dotClass: 'bg-red-600', noteBgClass: 'bg-red-50 border-red-300 text-red-800 hover:bg-red-100/70', activeBadgeClass: 'bg-red-600 text-white' },
  { key: 'WON', label: 'Won', dotClass: 'bg-emerald-600', noteBgClass: 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100/70', activeBadgeClass: 'bg-emerald-600 text-white' },
  { key: 'LOST', label: 'Lost', dotClass: 'bg-white border border-slate-400', noteBgClass: 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50', activeBadgeClass: 'bg-white text-slate-700 border border-slate-300' },
];

export type LeadScheduleFilter = 'ALL' | 'TODAY' | 'OVERDUE' | 'UPCOMING' | 'UNSCHEDULED';

export const SCHEDULE_FILTER_OPTIONS: Array<{ value: LeadScheduleFilter; label: string }> = [
  { value: 'ALL', label: 'Lịch gọi: Tất cả' },
  { value: 'TODAY', label: 'Cần gọi hôm nay' },
  { value: 'OVERDUE', label: 'Quá hạn chưa gọi' },
  { value: 'UPCOMING', label: 'Lịch sắp tới' },
  { value: 'UNSCHEDULED', label: 'Chưa đặt lịch' },
];

// 3. THỰC THỂ LEAD ĐẦY ĐỦ PHÍA FRONTEND (ĐỒNG BỘ 100% VỚI FIRESTORE MODEL)
export interface AdditionalOwner {
  name?: string;
  phone?: string;
  cleanPhone?: string;
  email?: string;
  facebookUrl?: string;
}

export interface Lead {
  id: string;                       // Document UID của Firestore
  leadCustomId: string;             // Mã theo nguồn nhập (VD: IN-1001, AI-1001)
  source?: 'IN' | 'AI';             // Nguồn tạo Lead: IN (nhập tay/Excel) | AI (AI quét)
  restaurantName: string;           // Business Name
  address?: string;                 // Địa chỉ quán (số nhà, tên đường)
  state: string;                    // Mã bang 2 chữ cái viết hoa (VD: VA, CA, TX)
  hotline: string;                  // Số điện thoại chính quán (định dạng hiển thị)
  cleanPhone: string;               // 10 chữ số phẳng để index & tìm kiếm
  ownerName: string;                // Tên chủ quán
  ownerPhone: string;               // SĐT di động riêng của chủ quán
  cleanOwnerPhone: string;          // 10 chữ số phẳng của SĐT chủ quán
  ownerEmail: string;               // Email liên hệ của quán/chủ quán
  ownerFacebookUrl?: string;        // Facebook cá nhân của chủ quán
  additionalOwners?: AdditionalOwner[];    // Danh sách Owner 2, 3, 4, 5...
  additionalOwnerPhones?: string[];       // Mảng SĐT phẳng của các Owner bổ sung
  websiteUrl?: string;              // Website chính thức của nhà hàng
  googleMapsUrl: string;            // Link Google Maps
  facebookUrl: string;              // Link Fanpage Facebook
  posSystem?: string;               // Hệ thống POS / System đang dùng (Mặc định: Checking...)
  onlineOrdering?: string[];        // Danh sách nền tảng OO / Delivery (DoorDash, Uber Eats...)
  reviewRating?: number | null;     // Điểm sao trung bình chuẩn Mỹ 0.0 - 5.0 (VD: 4.7)
  reviewCount?: number;             // Số lượng review Google (Mặc định: 0)
  reviewUpdatedAt?: string | null;  // Ngày nhập/cập nhật lượng review (YYYY-MM-DD)
  status: LeadStatus;               // 1 trong 7 trạng thái  
  assignedTo: string;               // User ID của Sales phụ trách
  assignedName: string;             // Tên hiển thị của Sales phụ trách
  latestNote: string;               // Ghi chú mới nhất
  callCount: number;                // Tổng số cuộc gọi đã thực hiện
  lastCallDate: string | null;      // Ngày gọi gần nhất (ISO hoặc YYYY-MM-DD)
  nextCallDate: string | null;      // Ngày hẹn gọi lại tiếp theo (YYYY-MM-DD)
  dealValue: number;                // Giá trị hợp đồng thu về khi WON (USD)
  lostReason?: string;              // Lý do mất deal khi trạng thái là LOST
  aiEvaluation?: string;            // Nhận xét đánh giá của AI
  createdAt: string;                // Ngày tạo (ISO string)
  updatedAt: string;                // Ngày cập nhật gần nhất (ISO string)
  statusUpdatedAt?: string;         // Thời điểm đổi trạng thái   gần nhất (ISO string)
}

// 4. DTO ĐẦU VÀO FORM TẠO LEAD MỚI (KHỚP 100% HÌNH 1 - 12 Ô)
export interface CreateLeadInput {
  restaurantName: string;           // 🔴 Bắt buộc
  state: string;                    // 🔴 Bắt buộc (Mã 2 ký tự)
  hotline: string;                  // 🔴 Bắt buộc (Định dạng US Phone)
  address?: string;                 // ⚪ Tùy chọn
  ownerName?: string;               // ⚪ Tùy chọn
  ownerPhone?: string;              // ⚪ Tùy chọn
  ownerEmail?: string;              // ⚪ Tùy chọn
  ownerFacebookUrl?: string;        // ⚪ Facebook cá nhân của chủ quán
  additionalOwners?: AdditionalOwner[];    // ⚪ Danh sách Owner 2, 3, 4, 5...
  websiteUrl?: string;              // ⚪ Website nhà hàng
  googleMapsUrl?: string;           // ⚪ Tùy chọn
  facebookUrl?: string;             // ⚪ Tùy chọn
  status?: LeadStatus;              // ⚪ Mặc định NEW
  posSystem?: string;               // ⚪ Mặc định Checking...
  onlineOrdering?: string[];        // ⚪ Danh sách nền tảng OO / Delivery
  reviewRating?: number | null;     // ⚪ Điểm sao 0.0 - 5.0
  reviewCount?: number;             // ⚪ Mặc định 0
  reviewUpdatedAt?: string | null;  // ⚪ Ngày cập nhật review (YYYY-MM-DD)
  saleNote?: string;                // ⚪ Tùy chọn
  aiEvaluation?: string;            // ⚪ Tùy chọn
}

// 5. DTO CẬP NHẬT THÔNG TIN / TRẠNG THÁI LEAD
export interface UpdateLeadInput extends Omit<Partial<CreateLeadInput>, 'nextCallDate'> {
  nextCallDate?: string | null;     // Cho phép truyền null để xóa ngày hẹn khi WON hoặc LOST
  lastCallDate?: string | null;     // Ngày gọi gần nhất (YYYY-MM-DD)
  callCount?: number;               // Số cuộc gọi đã thực hiện
  status?: LeadStatus;
  dealValue?: number;
  lostReason?: string;
  latestNote?: string;
}

// 5.1 DTO BÀN GIAO 1 LEAD CHO SALES HOẶC THU HỒI VỀ KHO
export interface AssignLeadInput {
  targetSalesId: string;
}

// 5.2 DTO BÀN GIAO HÀNG LOẠT (BULK ASSIGN)
export interface BulkAssignLeadsInput {
  leadIds: string[];
  targetSalesId: string;
}

// 6. THAM SỐ TRUY VẤN DANH SÁCH LEADS (FILTER & PAGINATION)
export interface GetLeadsParams {
  page?: number;                    // Trang hiện tại (mặc định: 1)
  limit?: number;                   // Số dòng mỗi trang
  status?: LeadStatus;              // Lọc theo trạng thái
  schedule?: Exclude<LeadScheduleFilter, 'ALL'>; // Lọc theo Lịch gọi
  todayDate?: string;               // Ngày hiện tại YYYY-MM-DD theo múi giờ Client
  createdFrom?: string;             // Lọc theo ngày tạo từ YYYY-MM-DD
  createdTo?: string;               // Lọc theo ngày tạo đến YYYY-MM-DD
  state?: string;                   // Lọc theo bang
  search?: string;                  // Từ khóa tìm kiếm (Tên quán, SĐT, Mã TR-...)
  assignedTo?: string;              // Lọc theo Sales phụ trách (dành cho Admin)
}

// 7. PHẢN HỒI DANH SÁCH TỪ BACKEND
export interface GetLeadsResponse {
  items: Lead[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  statusCounts?: LeadStatusCounts;
}

// 8. KẾT QUẢ KIỂM TRA TRÙNG SỐ ĐIỆN THOẠI (<20MS)
export interface CheckPhoneResponse {
  isDuplicate: boolean;
  existingLead?: Lead;
  message?: string;
}

// 8.1 LOẠI KẾT QUẢ CUỘC GỌI & TIMELINE GHI CHÚ (POWER CALLING WORKSPACE)
export type CallResultType =
  | 'ANSWERED'
  | 'CALLBACK'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'VOICEMAIL'
  | 'NOTE_ONLY';

export interface LeadNote {
  id: string;
  leadId: string;
  authorId: string;
  authorName: string;
  callResult: CallResultType;
  content: string;
  nextCallDate?: string | null;
  createdAt: string;
}

export interface CreateLeadNoteInput {
  callResult: CallResultType;
  content: string;
  nextCallDate?: string | null;
  status?: LeadStatus;
}

export const CALL_RESULT_CONFIG: Record<
  CallResultType,
  { label: string; badgeClass: string }
> = {
  ANSWERED: { label: 'Nghe máy', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CALLBACK: { label: 'Hẹn gọi lại', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
  NO_ANSWER: { label: 'Không bắt máy', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  BUSY: { label: 'Máy bận', badgeClass: 'bg-orange-50 text-orange-700 border-orange-200' },
  VOICEMAIL: { label: 'Hộp thư thoại', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  NOTE_ONLY: { label: 'Ghi chú', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
};

// 8.2 IMPORT LEADS TỪ EXCEL (PREVIEW & KẾT QUẢ BATCH)
export type ImportRowStatus = 'VALID' | 'INVALID' | 'DUPLICATE_IN_FILE' | 'DUPLICATE_IN_DB';

export interface ImportLeadPreviewItem extends Omit<CreateLeadInput, 'status'> {
  rowNumber: number;
  status: ImportRowStatus;
  errorMessage?: string;
  duplicateInfo?: string;
}

export interface ImportLeadsResult {
  importedCount: number;
  skippedDuplicateCount: number;
  skippedInvalidCount: number;
  skippedDetails: Array<{
    rowNumber: number;
    restaurantName: string;
    hotline: string;
    reason: string;
  }>;
}

// 8.3 ADMIN DASHBOARD ANALYTICS
export type DashboardPeriod = 'today' | '7d' | '30d' | 'all';

export interface AdminDashboardResponse {
  period: DashboardPeriod;
  today: string;
  kpis: {
    wonRevenue: number;
    wonCount: number;
    pipelineTotal: number;
    newCount: number;
    followUpCount: number;
    hotLeadCount: number;
    unassignedCount: number;
    overdueCount: number;
    totalCalls: number;
    answeredCount: number;
    answeredRate: number;
  };
  funnel: Array<{
    status: LeadStatus;
    label: string;
    count: number;
    conversionFromPrev: number;
  }>;
  callOutcomes: Array<{
    key: Exclude<CallResultType, 'NOTE_ONLY'>;
    label: string;
    count: number;
    percent: number;
  }>;
  salesPerformance: Array<{
    salesId: string;
    fullName: string;
    displayLabel: string;
    calls: number;
    wonCount: number;
    wonRevenue: number;
    overdueCount: number;
    activeLeads: number;
  }>;
  lostReasons: Array<{
    reason: string;
    count: number;
  }>;
  actionQueue: {
    unassignedQueue: Array<{
      id: string;
      leadCustomId: string;
      restaurantName: string;
      state: string;
      hotline: string;
      createdAt: string;
    }>;
    neglectedHotLeads: Array<{
      id: string;
      leadCustomId: string;
      restaurantName: string;
      status: LeadStatus;
      assignedName: string;
      nextCallDate: string | null;
      lastCallDate: string | null;
    }>;
  };
}

// 8.4 SALES DASHBOARD ANALYTICS
export interface SalesDashboardResponse {
  period: DashboardPeriod;
  today: string;
  kpis: {
    dueTodayCount: number;
    followUpTodayCount: number;
    newAssignedCount: number;
    overdueCount: number;
    todayCallsCount: number;
    wonCount: number;
    wonRevenue: number;
  };
  dailyActivity: Array<{
    date: string;
    label: string;
    calls: number;
    hotOrWon: number;
  }>;
  statusBreakdown: Array<{
    status: LeadStatus;
    label: string;
    count: number;
  }>;
  callQueue: Lead[];
}

// 9. BẢNG CẤU HÌNH GIAO DIỆN VÀ METADATA CHO 7 TRẠNG THÁI (SINGLE SOURCE OF TRUTH)
export const LEAD_STATUS_CONFIG: Record<
  LeadStatus,
  {
    label: string;
    description: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    dotColor: string;
    isFollowUp: boolean;
  }
> = {
  NEW: {
    label: 'New (Never Called)',
    description: 'Not yet contacted',
    bgClass: 'bg-slate-200',
    textClass: 'text-slate-800',
    borderClass: 'border-slate-300',
    dotColor: 'bg-slate-500',
    isFollowUp: false,
  },
  CALLING: {
    label: 'Calling',
    description: 'In outreach process',
    bgClass: 'bg-blue-600',
    textClass: 'text-white',
    borderClass: 'border-blue-700',
    dotColor: 'bg-blue-600',
    isFollowUp: true,
  },
  LOW_INTERESTED: {
    label: 'Low Interested',
    description: 'Needs further nurturing',
    bgClass: 'bg-yellow-400',
    textClass: 'text-yellow-950',
    borderClass: 'border-yellow-500',
    dotColor: 'bg-yellow-400',
    isFollowUp: true,
  },
  HIGH_INTERESTED: {
    label: 'High Interested',
    description: 'High prospect, inquired pricing',
    bgClass: 'bg-purple-600',
    textClass: 'text-white',
    borderClass: 'border-purple-700',
    dotColor: 'bg-purple-600',
    isFollowUp: true,
  },
  HOT_LEAD: {
    label: 'Hot (70-80%)',
    description: '70-80% close probability',
    bgClass: 'bg-red-600',
    textClass: 'text-white',
    borderClass: 'border-red-700',
    dotColor: 'bg-red-600',
    isFollowUp: true,
  },
  WON: {
    label: 'Won (Signed Deal)',
    description: 'Deal closed & signed',
    bgClass: 'bg-emerald-600',
    textClass: 'text-white',
    borderClass: 'border-emerald-700',
    dotColor: 'bg-emerald-600',
    isFollowUp: false,
  },
  LOST: {
    label: 'Lost (Declined)',
    description: 'Deal lost or declined',
    bgClass: 'bg-white',
    textClass: 'text-slate-700',
    borderClass: 'border-slate-300',
    dotColor: 'bg-white border border-slate-400',
    isFollowUp: false,
  },
};

// 10. DANH MỤC LÝ DO MẤT DEAL CHUẨN ĐỊNH SẴN (CHO POPUP LOST REASON)
export const LOST_REASONS: string[] = [
  'Chi phí cao / Không đủ ngân sách',
  'Đang dùng giải pháp khác (Toast / Clover / Square)',
  'Chủ quán không quan tâm / Từ chối thẳng',
  'Quán tạm dừng hoạt động / Sắp sang nhượng',
  'Tính năng chưa đáp ứng đúng nhu cầu',
  'Không thể liên hệ được chủ quán (No Answer nhiều lần)',
  'Lý do khác',
];

// 11. DANH SÁCH CÁC BANG TẠI MỸ (PHỤC VỤ DROPDOWN LỌC VÀ FORM THÊM)
export const US_STATES = [
  { code: 'VA', name: 'Virginia' },
  { code: 'CA', name: 'California' },
  { code: 'TX', name: 'Texas' },
  { code: 'FL', name: 'Florida' },
  { code: 'NY', name: 'New York' },
  { code: 'CO', name: 'Colorado' },
  { code: 'GA', name: 'Georgia' },
  { code: 'IL', name: 'Illinois' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'OH', name: 'Ohio' },
  { code: 'WA', name: 'Washington' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'NV', name: 'Nevada' },
  { code: 'OR', name: 'Oregon' },
  { code: 'NJ', name: 'New Jersey' },
];

// 12. DANH SÁCH 10 HỆ THỐNG POS PHỔ BIẾN TẠI MỸ (CHO DROPDOWN + TỰ NHẬP MỚI)
export const US_POS_SYSTEMS: string[] = [
  'Toast',
  'Clover',
  'Square',
  'Chowbus',
  'Lightspeed',
  'SpotOn',
  'TouchBistro',
  'Revel Systems',
  'Aloha (NCR)',
  'Micros (Oracle)',
];

// 13. DANH SÁCH NỀN TẢNG ONLINE ORDERING / DELIVERY PHỔ BIẾN TẠI MỸ (MULTI-SELECT)
export const US_OO_DELIVERY_PLATFORMS: string[] = [
  'DoorDash',
  'Uber Eats',
  'Grubhub',
  'Chowbus',
  'Toast',
  'Clover',
  'Menufy',
  'Slice',
  'Postmates',
  'Direct Website',
];
