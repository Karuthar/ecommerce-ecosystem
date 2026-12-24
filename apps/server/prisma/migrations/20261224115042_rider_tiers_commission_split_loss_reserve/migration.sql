-- CreateEnum
CREATE TYPE "RiderTier" AS ENUM ('STARTER', 'UPGRADED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('ORDER', 'DELIVERY', 'ESCROW', 'INVOICE', 'WALLET', 'SYSTEM');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "EscrowStatus" ADD VALUE 'SELLER_RELEASED';
ALTER TYPE "EscrowStatus" ADD VALUE 'RIDER_RELEASED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PayeeRole" ADD VALUE 'RIDER_BONUS';
ALTER TYPE "PayeeRole" ADD VALUE 'RIDER_STAKE';
ALTER TYPE "PayeeRole" ADD VALUE 'LOSS_RESERVE';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TransactionType" ADD VALUE 'RIDER_BONUS';
ALTER TYPE "TransactionType" ADD VALUE 'STAKE_DEPOSIT';
ALTER TYPE "TransactionType" ADD VALUE 'STAKE_SLASH';
ALTER TYPE "TransactionType" ADD VALUE 'LOSS_RESERVE_CREDIT';
ALTER TYPE "TransactionType" ADD VALUE 'LOSS_RESERVE_DEBIT';

-- AlterTable
ALTER TABLE "Escrow" ADD COLUMN     "lossReserve" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "platformShare" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "riderBonus" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "riderReleasedAt" TIMESTAMP(3),
ADD COLUMN     "riderStakeRetain" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "sellerReleasedAt" TIMESTAMP(3),
ALTER COLUMN "currency" SET DEFAULT 'DEBIT';

-- AlterTable
ALTER TABLE "Order" ALTER COLUMN "currency" SET DEFAULT 'DEBIT';

-- AlterTable
ALTER TABLE "Product" ALTER COLUMN "currency" SET DEFAULT 'DEBIT';

-- AlterTable
ALTER TABLE "RiderProfile" ADD COLUMN     "heldEarnings" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "heldOrderCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "isBanned" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stakeBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "tier" "RiderTier" NOT NULL DEFAULT 'STARTER';

-- AlterTable
ALTER TABLE "Wallet" ALTER COLUMN "currency" SET DEFAULT 'DEBIT';

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LossReserve" (
    "id" TEXT NOT NULL,
    "balance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'DEBIT',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LossReserve_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TheftReport" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "deliveryId" TEXT NOT NULL,
    "riderId" TEXT NOT NULL,
    "reportedBy" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountLost" DOUBLE PRECISION NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TheftReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");

-- CreateIndex
CREATE INDEX "Notification_isRead_idx" ON "Notification"("isRead");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
