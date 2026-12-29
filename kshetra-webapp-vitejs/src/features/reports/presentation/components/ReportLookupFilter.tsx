import { useMemo, useState } from 'react'

import { useDebounce } from '@/shared/hooks/useDebounce'
import { SearchSelect } from '@/shared/ui'

import { useReportOptionsQuery } from '@/features/reports/application/queries/useReportQueries'
import type { ReportFilter } from '@/features/reports/domain/entities/report'

export interface ReportLookupFilterProps {
  /** A filter whose choices come out of the database: it names an `optionsSource`. */
  filter: ReportFilter
  value: string
  onChange: (value: string) => void
}

/**
 * A god, pooja, poojari… dropdown that can be typed into.
 *
 * The matching is the server's: names are Malayalam while the office types
 * English letters, and `report/options/<source>/?search=` reads Manglish. It is
 * also the only way to reach an entry past the first page of a long list.
 */
export function ReportLookupFilter({ filter, value, onChange }: ReportLookupFilterProps) {
  const [search, setSearch] = useState('')
  const term = search.trim()
  const debouncedTerm = useDebounce(term)

  // With nothing typed, a short list is already in hand from the catalogue.
  const needsFetch = term !== '' || filter.truncated
  const optionsQuery = useReportOptionsQuery(needsFetch ? filter.optionsSource : null, debouncedTerm)
  const waiting = needsFetch && (term !== debouncedTerm || optionsQuery.isPending)

  const allLabel = filter.placeholder ?? `All ${filter.label.toLowerCase()}`
  const fetched = optionsQuery.data
  const options = useMemo(() => {
    // Nothing is offered while a term is unanswered: Enter would otherwise pick
    // from the previous term's matches.
    const found = needsFetch ? (waiting ? [] : (fetched ?? [])) : filter.options
    const choices = found.filter((o) => o.value !== '').map((o) => ({ value: o.value, label: o.label }))
    // "All …" leads the full list, and is left out of matches for a typed term.
    return term === '' ? [{ value: '', label: allLabel }, ...choices] : choices
  }, [needsFetch, waiting, fetched, filter.options, term, allLabel])

  return (
    <SearchSelect
      size="sm"
      aria-label={filter.label}
      options={options}
      value={value}
      onChange={onChange}
      search={search}
      onSearchChange={setSearch}
      placeholder={allLabel}
      loading={waiting}
      emptyLabel={optionsQuery.isError ? 'Could not load the list' : 'No matches'}
    />
  )
}
