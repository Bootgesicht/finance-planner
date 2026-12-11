package com.bootgesicht.financeplanner.dto;

public class DescriptionSuggestionResponse {

    private final String description;
    private final Integer categoryId;
    private final String categoryName;
    private final Integer subcategoryId;
    private final String subcategoryName;

    public DescriptionSuggestionResponse(String description, Integer categoryId, String categoryName,
            Integer subcategoryId, String subcategoryName) {
        this.description = description;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.subcategoryId = subcategoryId;
        this.subcategoryName = subcategoryName;
    }

    public String getDescription() {
        return description;
    }

    public Integer getCategoryId() {
        return categoryId;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public Integer getSubcategoryId() {
        return subcategoryId;
    }

    public String getSubcategoryName() {
        return subcategoryName;
    }
}
