ALTER TABLE assets
ADD COLUMN warranty_expiry_date DATE NULL;

CREATE INDEX idx_assets_warranty_expiry ON assets (warranty_expiry_date);