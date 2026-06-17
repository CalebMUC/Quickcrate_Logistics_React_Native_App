/**
 * Quickcrate Express — Shared API Types
 *
 * These mirror the .NET backend DTOs exactly so we get
 * end-to-end type safety from response → store → UI.
 */

// ─── Enums ────────────────────────────────────────────────────

export type UserRole = 'Merchant' | 'Driver' | 'Admin';

export type VerificationStatus =
  | 'Pending'
  | 'UnderReview'
  | 'Verified'
  | 'Rejected';

export type LoadStatus =
  | 'Draft'
  | 'Published'
  | 'Matched'
  | 'Confirmed'
  | 'InTransit'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled'
  | 'Disputed';

export type VehicleType =
  | 'PickupTruck'
  | 'MediumTruck'
  | 'LargeRig'
  | 'Trailer';

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Failed'
  | 'Cancelled'
  | 'Refunded';

export type DocumentType =
  | 'NationalID'
  | 'DrivingLicense'
  | 'Logbook'
  | 'InsuranceCertificate'
  | 'RoadWorthinessCertificate';

export type DisputeReason =
  | 'CargoMissing'
  | 'CargoMissing'
  | 'CargoMissing'
  | 'LateDelivery'
  | 'CargoMissing'
  | 'Other';

// ─── User & Auth ──────────────────────────────────────────────

export interface UserProfile {
  id: string;
  phoneNumber: string;
  fullName: string;
  email: string;
  userType: UserRole;
  isPhoneVerified: boolean;
  isEmailVerified: boolean;
  verificationStatus: VerificationStatus;
  averageRating: number;
  completedJobs: number;
  totalRatings?: number;
  // Merchant fields
  businessName?: string;
  businessRegistrationNumber?: string;
  // Driver fields
  vehicleType?: VehicleType;
  vehicleRegistration?: string;
  vehicleCapacityTons?: number;
  drivingLicenseNumber?: string;
  nationalIdNumber?: string;
  // Location
  currentCity?: string;
  latitude?: number;
  longitude?: number;
  // Timestamps
  createdAt?: string;
  lastLoginAt?: string;
  isActive?: boolean;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}

export interface ApiError {
  error: string;
  errors?: string[];
}

// ─── Pagination ───────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// ─── Driver ───────────────────────────────────────────────────

export interface Truck {
  id: string;
  plateNumber: string;
  vehicleType: VehicleType;
  capacityTons: number;
  make: string;
  model: string;
  year: number;
  isActive: boolean;
  isVerified: boolean;
  isAvailable: boolean;
  color?: string;
  insuranceCompany?: string;
  insurancePolicyNumber?: string;
  insuranceExpiryDate?: string;
  createdAt?: string;
}

export interface DriverDocument {
  id: string;
  documentType: DocumentType;
  fileName: string;
  documentUrl: string;
  isVerified: boolean;
  verifiedAt: string | null;
  expiryDate: string | null;
  createdAt: string;
}

export interface DriverProfile extends UserProfile {
  trucks: Truck[];
  documents: DriverDocument[];
}

export interface DriverEarnings {
  totalGrossEarningsKES: number;
  totalNetEarningsKES: number;
  totalPendingKES: number;
  totalPaidKES: number;
  platformFeePercent: number;
  totalPlatformFeesKES: number;
  totalTrips: number;
  averageEarningsPerTripKES: number;
  thisMonthGrossKES: number;
  thisMonthTrips: number;
  recentEarnings: EarningEntry[];
}

export interface EarningEntry {
  loadId: string;
  trackingCode: string;
  grossAmountKES: number;
  platformFeeKES: number;
  netAmountKES: number;
  status: PaymentStatus;
  completedAt: string;
}

// ─── Load ────────────────────────────────────────────────────

export interface LoadSummary {
  id: string;
  trackingCode: string;
  title: string;
  status: LoadStatus;
  pickupCity: string;
  deliveryCity: string;
  offerAmountKES: number;
  agreedAmountKES?: number;   // set when driver accepted (may differ — counter-offer)
  paymentStatus?: PaymentStatus;
  driverName?: string | null;
  driverPhoneNumber?: string | null;
  pickupDate: string;
  createdAt: string;
}

export interface LoadLocation {
  latitude: number;
  longitude: number;
  updatedAt: string;
  speed?: number;
  heading?: number;
}

export interface DriverInfo {
  id: string;
  fullName: string;
  phoneNumber: string;
  averageRating: number;
  completedJobs: number;
  truck: {
    plateNumber: string;
    vehicleType: VehicleType;
    make: string;
    model: string;
  };
}

export interface LoadDetail {
  id: string;
  trackingCode: string;
  title: string;
  status: LoadStatus;
  pickupCity: string;
  pickupLocation: string;
  pickupLatitude: number;
  pickupLongitude: number;
  deliveryCity: string;
  deliveryLocation: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  weightTons: number;
  requiredVehicleType: VehicleType;
  offerAmountKES: number;
  agreedAmountKES?: number;
  distanceKm?: number;
  estimatedDurationHours?: number;
  pickupDate: string;
  description: string;
  cargoType?: string;
  isUrgent?: boolean;
  requiresInsurance?: boolean;
  createdAt: string;
  updatedAt?: string;
  matchedAt?: string;
  confirmedAt?: string;
  inTransitAt?: string;
  driverId?: string | null;
  driverName?: string | null;
  driverPhoneNumber?: string | null;
  driverRating?: number | null;
  currentLocation?: LoadLocation;
  paymentStatus?: PaymentStatus;
}

export interface AvailableLoad {
  id: string;
  title: string;
  pickupCity: string;
  pickupAddress: string;
  pickupLatitude: number;
  pickupLongitude: number;
  deliveryCity: string;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  weightTons: number;
  requiredVehicleType: VehicleType;
  offerAmountKES: number;
  distanceKm: number;
  pickupDate: string;
  cargoDescription: string;
  status: LoadStatus;
  merchantName: string;
}

// ─── Trip ────────────────────────────────────────────────────

export interface ActiveTrip {
  id: string;
  loadId?: string;           // alias for id — kept for backwards compat
  title: string;
  trackingCode: string;
  status: LoadStatus;
  merchantId?: string;
  merchantName?: string;
  merchantPhone?: string;
  pickupLocation: string;
  pickupAddress?: string;    // alias used in some screens
  pickupCity?: string;
  pickupDate: string;
  deliveryLocation: string;
  deliveryAddress?: string;  // alias used in some screens
  deliveryCity?: string;
  deliveryDeadline?: string;
  offerAmountKES: number;
  agreeAmountKES?: number;
  distanceKm?: number;
  cargoDescription?: string;
  truckId?: string;
  truckPlateNumber?: string;
  matchedAt: string;
  confirmedAt?: string | null;
  inTransitAt?: string | null;
  deliveredAt?: string | null;
}

// ─── Payment ────────────────────────────────────────────────

export interface PaymentInitResponse {
  paymentId: string;
  checkoutRequestId: string;
  merchantRequestId: string;
  amountKES: number;
  phoneNumber: string;
  message: string;
  status: PaymentStatus;
  initiatedAt: string;
}

export interface PaymentStatusResponse {
  paymentId: string;
  loadId: string;
  status: PaymentStatus;
  amountKES: number;
  mpesaReceiptNumber?: string;
  phoneNumber: string;
  paidAt?: string;
  checkoutRequestId: string;
}

// ─── Merchant Analytics ──────────────────────────────────────

export interface MerchantAnalytics {
  totalLoads: number;
  activeLoads: number;
  completedLoads: number;
  cancelledLoads: number;
  totalSpentKES: number;
  thisMonthSpentKES: number;
  thisMonthLoads: number;
  averageLoadCostKES: number;
  topRoutes: RouteStats[];
  monthlyBreakdown: MonthlyStats[];
}

export interface RouteStats {
  from: string;
  to: string;
  count: number;
  avgCostKES: number;
}

export interface MonthlyStats {
  month: string;
  loads: number;
  spentKES: number;
}

// ─── Fare Estimate ───────────────────────────────────────────

export interface FareEstimate {
  estimatedAmountKES: number;
  minimumAmountKES: number;
  maximumAmountKES: number;
  distanceKm: number;
  estimatedDurationHours: number;
  vehicleType: VehicleType;
  baseFareKES: number;
  perKmRateKES: number;
  estimatedAt: string;
}

// ─── Admin ───────────────────────────────────────────────────

export interface PendingDriver {
  driverId: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  submittedAt: string;
  documentCount: number;
  truckCount: number;
  hasNationalID: boolean;
  hasDrivingLicense: boolean;
  hasLogbook: boolean;
  allRequiredDocumentsUploaded: boolean;
  hasTruck: boolean;
  readyForVerification: boolean;
}

export interface PendingTruck extends Truck {
  truckId: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  driverVerificationStatus: VerificationStatus;
  driverIsVerified: boolean;
  readyForVerification: boolean;
  registeredAt: string;
}

// ─── SignalR Events ──────────────────────────────────────────

export interface LocationUpdatedEvent {
  loadId: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  accuracy: number;
  timestamp: string;
}

export interface LoadStatusUpdatedEvent {
  loadId: string;
  trackingCode: string;
  previousStatus: LoadStatus;
  newStatus: LoadStatus;
  timestamp: string;
  notes?: string;
}

export interface PaymentStatusUpdatedEvent {
  loadId: string;
  paymentId: string;
  status: PaymentStatus;
  amountKES: number;
  mpesaReceiptNumber?: string;
  timestamp: string;
}

export interface DriverAssignedEvent {
  loadId: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  truckPlateNumber: string;
  truckType: VehicleType;
  timestamp: string;
}
