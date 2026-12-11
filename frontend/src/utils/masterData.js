export const CATEGORY_KIND_LABELS = {
    EXPENSE: 'Ausgabe', INCOME: 'Einnahme', SAVING: 'Sparen / Investieren'
}

export function getItemName(type, item) {
    return type === 'category' ? item.categoryName : item.name
}

export function getItemId(type, item) {
    return type === 'category' ? item.categoryId : item.id
}

export function getCategoryLabel(category) {
    return `${category.categoryName}${category.archived ? ' (archiviert)' : ''}`
}

export function getSubcategoryLabel(subcategory, categories, parentCategoryId) {
    const parent = categories.find(category => String(category.categoryId) === String(parentCategoryId))
    return `${subcategory.name}${subcategory.archived || parent?.archived ? ' (archiviert)' : ''}`
}
