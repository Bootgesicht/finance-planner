import { getCategoryLabel, getSubcategoryLabel } from '../utils/masterData'

function EntryFilters({ filters, persons, categories, subcategories, users, onChange,
    handleCategoryChange, handleSearch, handleResetFilters }) {
    const { startDate, endDate, personId, categoryId, subcategoryId, description, createdByUserId } = filters
    return (
        <div className="card mt-4">
            <div className="card-body">
                <h5 className="card-title mb-3">Filter</h5>

                <form onSubmit={handleSearch}>
                    <div className="row g-3">
                        <div className="col-12 col-md-2">
                            <label className="form-label" htmlFor="entry-filter-startDate">Von Datum</label>
                            <input
                                id="entry-filter-startDate"
                                type="date"
                                className="form-control"
                                value={startDate}
                                onChange={(event) => onChange('startDate', event.target.value)}
                            />
                        </div>

                        <div className="col-12 col-md-2">
                            <label className="form-label" htmlFor="entry-filter-endDate">Bis Datum</label>
                            <input
                                id="entry-filter-endDate"
                                type="date"
                                className="form-control"
                                value={endDate}
                                onChange={(event) => onChange('endDate', event.target.value)}
                            />
                        </div>

                        <div className="col-12 col-md-2">
                            <label className="form-label" htmlFor="entry-filter-personId">Person</label>
                            <select
                                id="entry-filter-personId"
                                className="form-select"
                                value={personId}
                                onChange={(event) => onChange('personId', event.target.value)}
                            >
                                <option value="">Alle</option>

                                {persons.map(person => (
                                    <option key={person.personId} value={person.personId}>
                                        {person.personName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-2">
                            <label className="form-label" htmlFor="entry-filter-categoryId">Kategorie</label>
                            <select
                                id="entry-filter-categoryId"
                                className="form-select"
                                value={categoryId}
                                onChange={handleCategoryChange}
                            >
                                <option value="">Alle</option>

                                {categories.map(category => (
                                    <option key={category.categoryId} value={category.categoryId}>
                                        {getCategoryLabel(category)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-2">
                            <label className="form-label" htmlFor="entry-filter-subcategoryId">Subkategorie</label>
                            <select
                                id="entry-filter-subcategoryId"
                                className="form-select"
                                value={subcategoryId}
                                onChange={(event) => onChange('subcategoryId', event.target.value)}
                                disabled={!categoryId}
                            >
                                <option value="">Alle</option>

                                {subcategories.map(subcategory => (
                                    <option key={subcategory.id} value={subcategory.id}>
                                        {getSubcategoryLabel(subcategory, categories, categoryId)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-12 col-md-2">
                            <label className="form-label" htmlFor="entry-filter-description">Beschreibung</label>
                            <input
                                id="entry-filter-description"
                                type="text"
                                className="form-control"
                                value={description}
                                onChange={(event) => onChange('description', event.target.value)}
                                placeholder="z. B. Rewe"
                            />
                        </div>

                        <div className="col-12 col-md-2">
                            <label className="form-label" htmlFor="entry-filter-createdByUserId">Eingetragen von</label>
                            <select
                                id="entry-filter-createdByUserId"
                                className="form-select"
                                value={createdByUserId}
                                onChange={(event) => onChange('createdByUserId', event.target.value)}
                            >
                                <option value="">Alle</option>
                                {users.map(user => (
                                    <option key={user.id} value={user.id}>
                                        {user.displayName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="d-flex gap-2 mt-3">
                        <button type="submit" className="btn btn-primary">
                            Filtern
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={handleResetFilters}
                        >
                            Filter zurücksetzen
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default EntryFilters
