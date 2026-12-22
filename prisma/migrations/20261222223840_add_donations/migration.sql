-- CreateTable
CREATE TABLE "donations" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "frequency" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'en_attente',
    "donor_name" TEXT NOT NULL,
    "donor_email" TEXT NOT NULL,
    "wants_receipt" BOOLEAN NOT NULL DEFAULT false,
    "receipt_address" TEXT,
    "profile_id" TEXT,
    "ip_hash" TEXT,
    "consent_at" TIMESTAMP(3) NOT NULL,
    "received_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "donations_reference_key" ON "donations"("reference");

-- CreateIndex
CREATE INDEX "donations_status_created_at_idx" ON "donations"("status", "created_at");

-- CreateIndex
CREATE INDEX "donations_ip_hash_created_at_idx" ON "donations"("ip_hash", "created_at");

-- CreateIndex
CREATE INDEX "donations_profile_id_idx" ON "donations"("profile_id");

-- AddForeignKey
ALTER TABLE "donations" ADD CONSTRAINT "donations_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
