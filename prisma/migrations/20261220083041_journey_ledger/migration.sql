-- CreateEnum
CREATE TYPE "WishSource" AS ENUM ('LOCAL', 'VIBRAVAULT');

-- CreateTable
CREATE TABLE "TaskCompletion" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taskId" TEXT,
    "key" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskCompletion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WishItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT,
    "priceCents" INTEGER,
    "savedCents" INTEGER,
    "source" "WishSource" NOT NULL DEFAULT 'LOCAL',
    "externalId" TEXT,
    "targetMonth" TIMESTAMP(3),
    "boughtAt" TIMESTAMP(3),
    "syncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WishItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TaskCompletion_userId_idx" ON "TaskCompletion"("userId");

-- CreateIndex
CREATE INDEX "TaskCompletion_taskId_idx" ON "TaskCompletion"("taskId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskCompletion_userId_key_key" ON "TaskCompletion"("userId", "key");

-- CreateIndex
CREATE INDEX "WishItem_userId_idx" ON "WishItem"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WishItem_userId_source_externalId_key" ON "WishItem"("userId", "source", "externalId");

-- AddForeignKey
ALTER TABLE "TaskCompletion" ADD CONSTRAINT "TaskCompletion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskCompletion" ADD CONSTRAINT "TaskCompletion_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WishItem" ADD CONSTRAINT "WishItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hand-added guards (Prisma can't express CHECK constraints): money is never negative,
-- a ledger key is never empty, and a synced item always says which outside row it mirrors.
ALTER TABLE "WishItem" ADD CONSTRAINT "WishItem_priceCents_nonneg" CHECK ("priceCents" IS NULL OR "priceCents" >= 0);
ALTER TABLE "WishItem" ADD CONSTRAINT "WishItem_savedCents_nonneg" CHECK ("savedCents" IS NULL OR "savedCents" >= 0);
ALTER TABLE "WishItem" ADD CONSTRAINT "WishItem_external_has_id" CHECK ("source" = 'LOCAL' OR "externalId" IS NOT NULL);
ALTER TABLE "TaskCompletion" ADD CONSTRAINT "TaskCompletion_key_not_empty" CHECK (length("key") > 0);
