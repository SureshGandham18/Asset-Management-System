package com.enterprise.asset_management.asset.dto;

import java.io.Serializable;
import java.time.Instant;
import java.time.LocalDate;

import com.enterprise.asset_management.asset.model.AssetStatus;

import lombok.Builder;
import lombok.Data;

@Data 
@Builder 
public class AssetResponse implements Serializable {
    private static final long serialVersionUID = 1L;

    private Long id;
    private String name;
    private String serialNumber;
    private String assetType;
    private AssetStatus status;
    private LocalDate warrantyExpiryDate;
    private Instant createdAt;
}