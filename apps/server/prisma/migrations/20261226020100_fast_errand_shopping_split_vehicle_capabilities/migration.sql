-- Safe RiderTier enum rename: UPGRADED → UPGRADED_STAKED (in place, no drop)
ALTER TYPE "RiderTier" RENAME VALUE 'UPGRADED' TO 'UPGRADED_STAKED';

-- ServiceCategory enum (new)
CREATE TYPE "ServiceCategory" AS ENUM ('FAST_ERRAND', 'SHOPPING', 'TAXI_CARHIRE', 'HEAVY_TRANSPORT', 'MEDICAL_COURIER');

-- VehicleType enum (new)
CREATE TYPE "VehicleType" AS ENUM (
  'ON_FOOT', 'BICYCLE', 'E_SCOOTER', 'MOTORCYCLE_BODA', 'KEKE', 'TUK_TUK',
  'SEDAN', 'HATCHBACK', 'OMNIVAN', 'BUS', 'PICKUP', 'LIGHT_TRUCK',
  'HEAVY_TRUCK', 'ANIMAL_CARRIER', 'REFRIGERATED_VAN'
);

-- RiderProfile: vehicleType String → VehicleType enum (safe cast, no data loss)
ALTER TABLE "RiderProfile" ALTER COLUMN "vehicleType" DROP DEFAULT;
ALTER TABLE "RiderProfile" ALTER COLUMN "vehicleType" TYPE "VehicleType" USING UPPER("vehicleType")::"VehicleType";
ALTER TABLE "RiderProfile" ALTER COLUMN "vehicleType" SET DEFAULT 'BICYCLE'::"VehicleType";

-- RiderProfile: add capabilities
ALTER TABLE "RiderProfile" ADD COLUMN "capabilities" "ServiceCategory"[] DEFAULT ARRAY[]::"ServiceCategory"[];

-- Order: new columns
ALTER TABLE "Order" ADD COLUMN "orderCategory" "ServiceCategory" NOT NULL DEFAULT 'SHOPPING';
ALTER TABLE "Order" ADD COLUMN "distanceKm" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "isPeak" BOOLEAN NOT NULL DEFAULT false;

-- Escrow: new columns
ALTER TABLE "Escrow" ADD COLUMN "orderCategory" "ServiceCategory" NOT NULL DEFAULT 'SHOPPING';
ALTER TABLE "Escrow" ADD COLUMN "buyerLoyalty" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Escrow" ADD COLUMN "riderPayoutBase" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Wallet: new columns
ALTER TABLE "Wallet" ADD COLUMN "loyaltyBalance" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Wallet" ADD COLUMN "buyerStakeBalance" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- TransactionType enum: add LOYALTY_CREDIT, BUYER_STAKE_CREDIT, VOUCHER_CREDIT
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'LOYALTY_CREDIT';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'BUYER_STAKE_CREDIT';
ALTER TYPE "TransactionType" ADD VALUE IF NOT EXISTS 'VOUCHER_CREDIT';

-- PayeeRole enum: add BUYER_LOYALTY, INSURANCE
ALTER TYPE "PayeeRole" ADD VALUE IF NOT EXISTS 'BUYER_LOYALTY';
ALTER TYPE "PayeeRole" ADD VALUE IF NOT EXISTS 'INSURANCE';