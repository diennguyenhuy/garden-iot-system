-- AlterTable
ALTER TABLE "vegetable_prices" ALTER COLUMN "effective_to" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "gardens_owner_id_idx" ON "gardens"("owner_id");

-- Vegetable constraints
ALTER TABLE "vegetables"
ADD CONSTRAINT "vegetables_quantity_imported_check"
CHECK ("quantity_imported" >= 0);

ALTER TABLE "vegetables"
ADD CONSTRAINT "vegetables_quantity_sold_check"
CHECK (
    "quantity_sold" >= 0
    AND "quantity_sold" <= "quantity_imported"
);

ALTER TABLE "vegetables"
ADD CONSTRAINT "vegetables_selling_price_check"
CHECK ("selling_price" >= 0);


-- Vegetable price constraints
ALTER TABLE "vegetable_prices"
ADD CONSTRAINT "vegetable_prices_price_check"
CHECK ("price" >= 0);

ALTER TABLE "vegetable_prices"
ADD CONSTRAINT "vegetable_prices_effective_period_check"
CHECK (
    "effective_to" IS NULL
    OR "effective_to" > "effective_from"
);


-- Sale constraints
ALTER TABLE "sales"
ADD CONSTRAINT "sales_total_amount_check"
CHECK ("total_amount" >= 0);


-- Sale item constraints
ALTER TABLE "sale_items"
ADD CONSTRAINT "sale_items_quantity_check"
CHECK ("quantity" > 0);

ALTER TABLE "sale_items"
ADD CONSTRAINT "sale_items_unit_price_check"
CHECK ("unit_price" >= 0);


-- Sensor data constraints
ALTER TABLE "sensor_data"
ADD CONSTRAINT "sensor_data_humidity_check"
CHECK ("humidity" BETWEEN 0 AND 100);
