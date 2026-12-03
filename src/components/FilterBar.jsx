import { SearchIcon } from './Icons'

// Search box: matches task title, description, key, or the assignee's name
function FilterBar({ searchText, onSearchChange, onClear, visibleCount, totalCount }) {
  const filtering = searchText.trim() !== ''

  return (
    <div className="filter-bar">
      {/* Search box */}
      <label className="search-box">
        <SearchIcon />
        <span className="visually-hidden">Search tasks or people</span>
        <input
          type="search"
          className="search-input"
          value={searchText}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search tasks or people"
        />
      </label>

      {/* Only shown while searching */}
      {filtering && (
        <>
          <button type="button" className="clear-filters" onClick={onClear}>
            Clear
          </button>
          <span className="filter-summary">
            Showing {visibleCount} of {totalCount} tasks
          </span>
        </>
      )}
    </div>
  )
}

export default FilterBar