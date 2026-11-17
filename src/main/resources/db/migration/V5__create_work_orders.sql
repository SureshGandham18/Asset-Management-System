CREATE TABLE IF NOT EXISTS work_orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    asset_id BIGINT NOT NULL,
    reported_by_id BIGINT NOT NULL,
    assigned_technician_id BIGINT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    resolution_notes TEXT NULL,
    scheduled_date TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_work_orders_asset FOREIGN KEY (asset_id) REFERENCES assets (id),
    CONSTRAINT fk_work_orders_reporter FOREIGN KEY (reported_by_id) REFERENCES employees (id),
    CONSTRAINT fk_work_orders_technician FOREIGN KEY (assigned_technician_id) REFERENCES employees (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_work_orders_asset_status ON work_orders (asset_id, status);
CREATE INDEX idx_work_orders_technician ON work_orders (assigned_technician_id);
CREATE INDEX idx_work_orders_priority ON work_orders (priority);