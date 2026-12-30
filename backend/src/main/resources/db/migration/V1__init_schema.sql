-- =============================================================================
-- VoyageIQ Smart Travel & Tourism Management System
-- V1__init_schema.sql (MySQL 8+ & H2 MySQL-mode compatible)
-- =============================================================================

-- 1. USERS & AUTHENTICATION
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    role VARCHAR(40) NOT NULL, -- ROLE_SUPER_ADMIN, ROLE_CUSTOMER, ROLE_AGENCY, ROLE_HOTEL_PROVIDER, ROLE_TOUR_OPERATOR, ROLE_GOVERNMENT
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, PENDING_APPROVAL, SUSPENDED, REJECTED
    organization_name VARCHAR(160),
    organization_license VARCHAR(100),
    preferred_currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
    travel_interests VARCHAR(500), -- comma-separated tags
    travel_style VARCHAR(60), -- LUXURY, BUDGET, BALANCED, ADVENTURE, CULTURAL, FAMILY, ECO
    country_code VARCHAR(3),
    avatar_url VARCHAR(500),
    bio VARCHAR(600),
    last_login_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);

CREATE TABLE refresh_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);

-- 2. GLOBAL GEOGRAPHY (195 countries, states/UTs/provinces, destinations)
CREATE TABLE countries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    iso2 VARCHAR(2) NOT NULL UNIQUE,
    iso3 VARCHAR(3) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    official_name VARCHAR(180),
    continent VARCHAR(40) NOT NULL,
    subregion VARCHAR(80),
    capital VARCHAR(100),
    currency_code VARCHAR(10) NOT NULL,
    currency_name VARCHAR(80),
    calling_code VARCHAR(20),
    primary_language VARCHAR(80),
    emergency_police VARCHAR(40),
    emergency_ambulance VARCHAR(40),
    emergency_fire VARCHAR(40),
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    visa_guidance VARCHAR(300),
    safety_index INT NOT NULL DEFAULT 75,
    un_status VARCHAR(30) NOT NULL DEFAULT 'MEMBER', -- MEMBER or OBSERVER
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_countries_continent ON countries(continent);
CREATE INDEX idx_countries_name ON countries(name);

CREATE TABLE regions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    country_id BIGINT NOT NULL,
    code VARCHAR(20) NOT NULL,
    name VARCHAR(120) NOT NULL,
    region_type VARCHAR(40) NOT NULL, -- STATE, UNION_TERRITORY, PROVINCE, REGION, EMIRATE, CANTON, PREFECTURE
    capital_city VARCHAR(100),
    tourist_arrivals_annual INT NOT NULL DEFAULT 0,
    tourism_revenue_usd DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    infrastructure_score INT NOT NULL DEFAULT 72,
    growth_rate_pct DECIMAL(6,2) NOT NULL DEFAULT 5.00,
    CONSTRAINT fk_regions_country FOREIGN KEY (country_id) REFERENCES countries(id) ON DELETE CASCADE,
    CONSTRAINT uq_regions_country_code UNIQUE (country_id, code)
);
CREATE INDEX idx_regions_country ON regions(country_id);

CREATE TABLE destinations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    country_id BIGINT NOT NULL,
    region_id BIGINT,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(180) NOT NULL UNIQUE,
    city VARCHAR(100) NOT NULL,
    category VARCHAR(40) NOT NULL, -- HERITAGE, BEACH, MOUNTAIN, WILDLIFE, RELIGIOUS, ADVENTURE, URBAN, HIDDEN_GEM, ISLAND, CULTURAL
    is_unesco BOOLEAN NOT NULL DEFAULT FALSE,
    is_hidden_gem BOOLEAN NOT NULL DEFAULT FALSE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT NOT NULL,
    attractions TEXT,
    best_season VARCHAR(120) NOT NULL,
    ideal_days INT NOT NULL DEFAULT 4,
    avg_budget_usd_per_day DECIMAL(10,2) NOT NULL,
    budget_tier VARCHAR(20) NOT NULL, -- BUDGET, MODERATE, PREMIUM, LUXURY
    accommodation_info TEXT,
    local_transport TEXT,
    safety_score INT NOT NULL DEFAULT 80,
    safety_notes VARCHAR(500),
    eco_score INT NOT NULL DEFAULT 70,
    carbon_footprint_kg_per_day DECIMAL(8,2) NOT NULL DEFAULT 42.00,
    local_language VARCHAR(80),
    currency_code VARCHAR(10),
    image_url VARCHAR(600),
    gallery_urls TEXT,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    rating DECIMAL(3,2) NOT NULL DEFAULT 4.50,
    review_count INT NOT NULL DEFAULT 0,
    annual_visitors INT NOT NULL DEFAULT 0,
    popularity_score INT NOT NULL DEFAULT 70,
    demand_trend VARCHAR(20) NOT NULL DEFAULT 'STABLE', -- RISING, STABLE, SEASONAL_PEAK, DECLINING
    weather_temp_c DECIMAL(5,2),
    weather_condition VARCHAR(80),
    weather_humidity_pct INT,
    weather_source VARCHAR(80),
    weather_updated_at TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_destinations_country FOREIGN KEY (country_id) REFERENCES countries(id),
    CONSTRAINT fk_destinations_region FOREIGN KEY (region_id) REFERENCES regions(id)
);
CREATE INDEX idx_destinations_country ON destinations(country_id);
CREATE INDEX idx_destinations_region ON destinations(region_id);
CREATE INDEX idx_destinations_category ON destinations(category);
CREATE INDEX idx_destinations_popularity ON destinations(popularity_score);

CREATE TABLE favorite_destinations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    destination_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_dest FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
    CONSTRAINT uq_fav_user_dest UNIQUE (user_id, destination_id)
);

CREATE TABLE destination_reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    destination_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    rating INT NOT NULL,
    title VARCHAR(140) NOT NULL,
    comment TEXT NOT NULL,
    travel_month VARCHAR(20),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rev_dest FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
    CONSTRAINT fk_rev_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_rev_dest ON destination_reviews(destination_id);

-- 3. TRAVEL PACKAGES & SEASONAL OFFERS (Agency)
CREATE TABLE travel_packages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    agency_id BIGINT NOT NULL,
    destination_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    package_scope VARCHAR(20) NOT NULL, -- DOMESTIC, INTERNATIONAL
    duration_days INT NOT NULL,
    price_usd DECIMAL(10,2) NOT NULL,
    discount_pct DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    max_travelers INT NOT NULL DEFAULT 20,
    available_slots INT NOT NULL DEFAULT 20,
    inclusions TEXT,
    exclusions TEXT,
    hotel_partner VARCHAR(140),
    transport_partner VARCHAR(140),
    commission_pct DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    rating DECIMAL(3,2) NOT NULL DEFAULT 4.50,
    booking_count INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, PAUSED, ARCHIVED
    image_url VARCHAR(600),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pkg_agency FOREIGN KEY (agency_id) REFERENCES users(id),
    CONSTRAINT fk_pkg_dest FOREIGN KEY (destination_id) REFERENCES destinations(id)
);
CREATE INDEX idx_pkg_agency ON travel_packages(agency_id);
CREATE INDEX idx_pkg_dest ON travel_packages(destination_id);

CREATE TABLE seasonal_offers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    owner_id BIGINT NOT NULL,
    package_id BIGINT,
    code VARCHAR(40) NOT NULL UNIQUE,
    title VARCHAR(140) NOT NULL,
    discount_pct DECIMAL(5,2) NOT NULL,
    min_amount_usd DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    usage_limit INT NOT NULL DEFAULT 100,
    used_count INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, EXPIRED, PAUSED
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_offer_owner FOREIGN KEY (owner_id) REFERENCES users(id),
    CONSTRAINT fk_offer_pkg FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE SET NULL
);

-- 4. HOTELS & ROOMS (Hotel Provider)
CREATE TABLE hotels (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    provider_id BIGINT NOT NULL,
    destination_id BIGINT NOT NULL,
    name VARCHAR(160) NOT NULL,
    star_rating INT NOT NULL DEFAULT 4,
    address VARCHAR(280),
    description TEXT,
    amenities TEXT,
    price_per_night_usd DECIMAL(10,2) NOT NULL,
    total_rooms INT NOT NULL DEFAULT 20,
    available_rooms INT NOT NULL DEFAULT 20,
    occupancy_pct DECIMAL(5,2) NOT NULL DEFAULT 65.00,
    seasonal_discount_pct DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    rating DECIMAL(3,2) NOT NULL DEFAULT 4.40,
    check_in_time VARCHAR(20) NOT NULL DEFAULT '14:00',
    check_out_time VARCHAR(20) NOT NULL DEFAULT '11:00',
    image_url VARCHAR(600),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_hotel_provider FOREIGN KEY (provider_id) REFERENCES users(id),
    CONSTRAINT fk_hotel_dest FOREIGN KEY (destination_id) REFERENCES destinations(id)
);
CREATE INDEX idx_hotel_provider ON hotels(provider_id);
CREATE INDEX idx_hotel_dest ON hotels(destination_id);

CREATE TABLE hotel_rooms (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hotel_id BIGINT NOT NULL,
    room_number VARCHAR(20) NOT NULL,
    room_type VARCHAR(60) NOT NULL, -- STANDARD, DELUXE, SUITE, FAMILY, VILLA
    capacity INT NOT NULL DEFAULT 2,
    price_usd DECIMAL(10,2) NOT NULL,
    availability_status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, OCCUPIED, MAINTENANCE, RESERVED
    amenities VARCHAR(300),
    CONSTRAINT fk_room_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE,
    CONSTRAINT uq_room_hotel_num UNIQUE (hotel_id, room_number)
);

-- 5. TOUR SCHEDULES, GUIDES & ACTIVITIES (Tour Operator)
CREATE TABLE tours (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    operator_id BIGINT NOT NULL,
    destination_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(40) NOT NULL, -- SIGHTSEEING, ADVENTURE, FOOD, HERITAGE, WILDLIFE, BOAT, CULTURAL
    description TEXT,
    meeting_point VARCHAR(200),
    start_datetime TIMESTAMP NOT NULL,
    duration_hours DECIMAL(5,2) NOT NULL,
    capacity INT NOT NULL DEFAULT 15,
    booked_count INT NOT NULL DEFAULT 0,
    price_usd DECIMAL(10,2) NOT NULL,
    guide_name VARCHAR(120),
    guide_phone VARCHAR(40),
    transport_vehicle VARCHAR(120),
    schedule_status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED', -- SCHEDULED, IN_PROGRESS, COMPLETED, DELAYED, CANCELLED
    last_schedule_note VARCHAR(400),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tour_operator FOREIGN KEY (operator_id) REFERENCES users(id),
    CONSTRAINT fk_tour_dest FOREIGN KEY (destination_id) REFERENCES destinations(id)
);
CREATE INDEX idx_tour_operator ON tours(operator_id);
CREATE INDEX idx_tour_dest ON tours(destination_id);

-- 6. BOOKINGS, PAYMENTS & REFUNDS
CREATE TABLE bookings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_ref VARCHAR(30) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    destination_id BIGINT NOT NULL,
    booking_type VARCHAR(30) NOT NULL, -- PACKAGE, HOTEL, FLIGHT, CAR_RENTAL, ACTIVITY, TOUR
    travel_scope VARCHAR(20) NOT NULL, -- DOMESTIC, INTERNATIONAL
    item_title VARCHAR(200) NOT NULL,
    package_id BIGINT,
    hotel_id BIGINT,
    tour_id BIGINT,
    agency_id BIGINT,
    provider_id BIGINT,
    operator_id BIGINT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    travelers_count INT NOT NULL DEFAULT 1,
    unit_price_usd DECIMAL(10,2) NOT NULL,
    discount_usd DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tax_usd DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_amount_usd DECIMAL(10,2) NOT NULL,
    currency_code VARCHAR(10) NOT NULL DEFAULT 'USD',
    status VARCHAR(30) NOT NULL DEFAULT 'CONFIRMED', -- PENDING, CONFIRMED, CHECKED_IN, COMPLETED, CANCELLED, REFUNDED
    payment_status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, PAID, PARTIAL, REFUNDED, FAILED
    payment_method VARCHAR(40) DEFAULT 'SANDBOX_CARD',
    provider_mode VARCHAR(30) NOT NULL DEFAULT 'SANDBOX_DEMO', -- LIVE_PROVIDER or SANDBOX_DEMO
    promo_code VARCHAR(40),
    special_requests VARCHAR(500),
    cancellation_reason VARCHAR(400),
    refund_amount_usd DECIMAL(10,2) DEFAULT 0.00,
    voucher_code VARCHAR(40),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_book_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_book_dest FOREIGN KEY (destination_id) REFERENCES destinations(id),
    CONSTRAINT fk_book_pkg FOREIGN KEY (package_id) REFERENCES travel_packages(id) ON DELETE SET NULL,
    CONSTRAINT fk_book_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE SET NULL,
    CONSTRAINT fk_book_tour FOREIGN KEY (tour_id) REFERENCES tours(id) ON DELETE SET NULL
);
CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_dest ON bookings(destination_id);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_created ON bookings(created_at);
CREATE INDEX idx_bookings_type ON bookings(booking_type);

CREATE TABLE payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    transaction_ref VARCHAR(60) NOT NULL UNIQUE,
    amount_usd DECIMAL(10,2) NOT NULL,
    payment_type VARCHAR(20) NOT NULL DEFAULT 'CHARGE', -- CHARGE, REFUND
    method VARCHAR(40) NOT NULL,
    gateway VARCHAR(40) NOT NULL DEFAULT 'SANDBOX',
    status VARCHAR(20) NOT NULL, -- SUCCEEDED, PENDING, FAILED, REFUNDED
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pay_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_pay_user FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_payments_booking ON payments(booking_id);

-- 7. ITINERARIES, GROUP TRIP COLLABORATION, BUDGET & DIGITAL WALLET
CREATE TABLE itineraries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    primary_destination_id BIGINT,
    multi_country_codes VARCHAR(120), -- e.g. FR,CH,IT
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    budget_usd DECIMAL(10,2) NOT NULL,
    estimated_cost_usd DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    actual_spent_usd DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    travelers_count INT NOT NULL DEFAULT 1,
    travel_style VARCHAR(40) NOT NULL DEFAULT 'BALANCED',
    is_group_trip BOOLEAN NOT NULL DEFAULT FALSE,
    share_code VARCHAR(24) UNIQUE,
    ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PLANNED', -- DRAFT, PLANNED, ACTIVE, COMPLETED
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_itin_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_itin_dest FOREIGN KEY (primary_destination_id) REFERENCES destinations(id) ON DELETE SET NULL
);
CREATE INDEX idx_itin_user ON itineraries(user_id);

CREATE TABLE itinerary_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    itinerary_id BIGINT NOT NULL,
    day_number INT NOT NULL,
    time_slot VARCHAR(30) NOT NULL, -- 09:00 AM
    title VARCHAR(180) NOT NULL,
    activity_type VARCHAR(40) NOT NULL, -- SIGHTSEEING, HOTEL, DINING, TRANSPORT, FLIGHT, ADVENTURE, FREE_TIME
    location_name VARCHAR(160),
    estimated_cost_usd DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    notes VARCHAR(500),
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_itin_item_itin FOREIGN KEY (itinerary_id) REFERENCES itineraries(id) ON DELETE CASCADE
);

CREATE TABLE trip_collaborators (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    itinerary_id BIGINT NOT NULL,
    member_name VARCHAR(120) NOT NULL,
    member_email VARCHAR(160) NOT NULL,
    role_label VARCHAR(40) NOT NULL DEFAULT 'MEMBER', -- ORGANIZER, MEMBER, VIEWER
    share_amount_usd DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    settled BOOLEAN NOT NULL DEFAULT FALSE,
    invited_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_collab_itin FOREIGN KEY (itinerary_id) REFERENCES itineraries(id) ON DELETE CASCADE
);

CREATE TABLE trip_expenses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    itinerary_id BIGINT,
    category VARCHAR(40) NOT NULL, -- FLIGHT, HOTEL, FOOD, TRANSPORT, ACTIVITIES, SHOPPING, INSURANCE, OTHER
    description VARCHAR(200) NOT NULL,
    amount_usd DECIMAL(10,2) NOT NULL,
    expense_date DATE NOT NULL,
    paid_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_exp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_exp_itin FOREIGN KEY (itinerary_id) REFERENCES itineraries(id) ON DELETE SET NULL
);

CREATE TABLE wallet_documents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    doc_type VARCHAR(40) NOT NULL, -- PASSPORT, VISA, INSURANCE, TICKET, VOUCHER, ID_CARD, VACCINATION
    title VARCHAR(160) NOT NULL,
    reference_number VARCHAR(100),
    issuing_country VARCHAR(60),
    expiry_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'VALID', -- VALID, EXPIRING_SOON, EXPIRED, PENDING
    notes VARCHAR(400),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. GOVERNMENT TOURISM ADVISORIES
CREATE TABLE travel_advisories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    country_id BIGINT NOT NULL,
    region_id BIGINT,
    created_by BIGINT,
    title VARCHAR(180) NOT NULL,
    severity VARCHAR(20) NOT NULL, -- LOW, MODERATE, HIGH, CRITICAL
    category VARCHAR(40) NOT NULL, -- WEATHER, HEALTH, SECURITY, INFRASTRUCTURE, EVENT, REGULATION
    summary TEXT NOT NULL,
    guidance TEXT,
    effective_from DATE NOT NULL,
    effective_until DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, RESOLVED, ARCHIVED
    source_name VARCHAR(120) NOT NULL DEFAULT 'VoyageIQ Tourism Authority',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_adv_country FOREIGN KEY (country_id) REFERENCES countries(id),
    CONSTRAINT fk_adv_region FOREIGN KEY (region_id) REFERENCES regions(id),
    CONSTRAINT fk_adv_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 9. AI DECISION INTELLIGENCE & CONVERSATIONS
CREATE TABLE ai_recommendations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    target_role VARCHAR(40) NOT NULL, -- ROLE_SUPER_ADMIN, ROLE_AGENCY, ROLE_HOTEL_PROVIDER, ROLE_GOVERNMENT
    category VARCHAR(40) NOT NULL, -- MARKETING, CAPACITY, PRICING, POLICY, RISK, PACKAGE, FORECAST
    title VARCHAR(200) NOT NULL,
    summary TEXT NOT NULL,
    rationale TEXT NOT NULL,
    supporting_data TEXT, -- JSON string of real metrics
    confidence_pct INT NOT NULL,
    impact_level VARCHAR(20) NOT NULL, -- HIGH, MEDIUM, LOW
    requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, DISMISSED
    reviewed_by BIGINT,
    reviewed_at TIMESTAMP,
    review_note VARCHAR(400),
    generated_by VARCHAR(60) NOT NULL DEFAULT 'LOCAL_DECISION_ENGINE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ai_rec_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX idx_ai_rec_role_status ON ai_recommendations(target_role, status);

CREATE TABLE ai_chat_messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    session_id VARCHAR(60) NOT NULL,
    sender VARCHAR(20) NOT NULL, -- USER, ASSISTANT, TOOL
    content TEXT NOT NULL,
    metadata_json TEXT,
    engine_mode VARCHAR(40) NOT NULL DEFAULT 'LOCAL_RAG_AGENT',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ai_msg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_ai_msg_user_session ON ai_chat_messages(user_id, session_id);

-- 10. NOTIFICATIONS, CURRENCY RATES, SETTINGS, AUDIT LOGS, REPORTS, SYNC JOBS
CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(600) NOT NULL,
    category VARCHAR(30) NOT NULL, -- BOOKING, PAYMENT, WEATHER, ADVISORY, AI_INSIGHT, SCHEDULE, SYSTEM
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    action_url VARCHAR(200),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_notif_user_read ON notifications(user_id, is_read);

CREATE TABLE currency_rates (
    code VARCHAR(10) PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    symbol VARCHAR(10) NOT NULL,
    rate_from_usd DECIMAL(14,6) NOT NULL,
    source_name VARCHAR(80) NOT NULL,
    is_live BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE platform_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value VARCHAR(500) NOT NULL,
    description VARCHAR(250),
    updated_by VARCHAR(160),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_user_id BIGINT,
    actor_email VARCHAR(160),
    actor_role VARCHAR(40),
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id VARCHAR(60),
    details VARCHAR(1000),
    ip_address VARCHAR(60),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
CREATE INDEX idx_audit_action ON audit_logs(action);

CREATE TABLE generated_reports (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    report_type VARCHAR(40) NOT NULL, -- DAILY_SUMMARY, WEEKLY_TRENDS, MONTHLY_EXECUTIVE, DEMAND_FORECAST, REGIONAL_POLICY
    title VARCHAR(180) NOT NULL,
    period_label VARCHAR(60) NOT NULL,
    summary TEXT NOT NULL,
    metrics_json TEXT,
    generated_by VARCHAR(120) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE integration_sync_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    integration_name VARCHAR(60) NOT NULL, -- WEATHER_API, CURRENCY_API, LLM_AGENT, OFFER_EXPIRY, AI_INSIGHTS, AUTO_REPORTS
    status VARCHAR(30) NOT NULL, -- SUCCESS, PARTIAL, UNAVAILABLE, SKIPPED, FAILED
    message VARCHAR(500) NOT NULL,
    records_affected INT NOT NULL DEFAULT 0,
    executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sync_logs_name ON integration_sync_logs(integration_name);
