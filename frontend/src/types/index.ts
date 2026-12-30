export type UserRole =
  | 'ROLE_SUPER_ADMIN'
  | 'ROLE_CUSTOMER'
  | 'ROLE_AGENCY'
  | 'ROLE_HOTEL_PROVIDER'
  | 'ROLE_TOUR_OPERATOR'
  | 'ROLE_GOVERNMENT'

export interface User {
  id: number
  fullName: string
  email: string
  phone?: string
  role: UserRole
  status: string
  organizationName?: string
  organizationLicense?: string
  preferredCurrency: string
  preferredLanguage: string
  travelInterests?: string
  travelStyle?: string
  countryCode?: string
  bio?: string
  lastLoginAt?: string
  createdAt?: string
}

export interface Destination {
  id: number
  name: string
  slug: string
  city: string
  countryIso2: string
  countryName: string
  continent: string
  regionName?: string
  regionId?: number
  category: string
  unesco: boolean
  hiddenGem: boolean
  featured: boolean
  description: string
  attractions?: string
  bestSeason: string
  idealDays: number
  avgBudgetUsdPerDay: number
  budgetTier: string
  accommodationInfo?: string
  localTransport?: string
  safetyScore: number
  safetyNotes?: string
  ecoScore: number
  carbonFootprintKgPerDay: number
  localLanguage?: string
  currencyCode?: string
  imageUrl?: string
  latitude: number
  longitude: number
  rating: number
  reviewCount: number
  annualVisitors: number
  popularityScore: number
  demandTrend: string
  weatherTempC?: number
  weatherCondition?: string
  weatherHumidityPct?: number
  weatherSource?: string
  weatherUpdatedAt?: string
  emergencyPolice?: string
  emergencyAmbulance?: string
  emergencyFire?: string
  visaGuidance?: string
  favorited?: boolean
  reviews?: Array<{
    id: number
    author: string
    rating: number
    title: string
    comment: string
    travelMonth?: string
    createdAt: string
  }>
}

export interface CurrencyRate {
  code: string
  name: string
  symbol: string
  rateFromUsd: number
  sourceName: string
  live: boolean
  updatedAt: string
}

export interface TravelPackage {
  id: number
  title: string
  description: string
  packageScope: string
  durationDays: number
  priceUsd: number
  discountPct: number
  maxTravelers: number
  availableSlots: number
  inclusions?: string
  exclusions?: string
  hotelPartner?: string
  transportPartner?: string
  commissionPct: number
  rating: number
  bookingCount: number
  status: string
  imageUrl?: string
  agencyName: string
  destinationId: number
  destinationName: string
  countryName: string
}

export interface Hotel {
  id: number
  name: string
  starRating: number
  address?: string
  description?: string
  amenities?: string
  pricePerNightUsd: number
  totalRooms: number
  availableRooms: number
  occupancyPct: number
  seasonalDiscountPct: number
  rating: number
  checkInTime: string
  checkOutTime: string
  imageUrl?: string
  destinationId: number
  destinationName: string
  city: string
  countryName: string
  status: string
}

export interface Tour {
  id: number
  title: string
  category: string
  description?: string
  meetingPoint?: string
  startDatetime: string
  durationHours: number
  capacity: number
  bookedCount: number
  priceUsd: number
  guideName?: string
  guidePhone?: string
  transportVehicle?: string
  scheduleStatus: string
  lastScheduleNote?: string
  destinationId: number
  destinationName: string
  countryName: string
}

export interface Booking {
  id: number
  bookingRef: string
  customerName: string
  customerEmail: string
  destinationId: number
  destinationName: string
  countryName: string
  bookingType: string
  travelScope: string
  itemTitle: string
  startDate: string
  endDate: string
  travelersCount: number
  unitPriceUsd: number
  discountUsd: number
  taxUsd: number
  totalAmountUsd: number
  currencyCode: string
  status: string
  paymentStatus: string
  paymentMethod?: string
  providerMode: string
  promoCode?: string
  refundAmountUsd?: number
  voucherCode?: string
  cancellationReason?: string
  createdAt: string
}

export interface AiRecommendation {
  id: number
  targetRole: string
  category: string
  title: string
  summary: string
  rationale: string
  supportingData?: string
  confidencePct: number
  impactLevel: string
  requiresHumanApproval: boolean
  status: string
  reviewedBy?: string
  reviewedAt?: string
  reviewNote?: string
  generatedBy: string
  createdAt: string
}
