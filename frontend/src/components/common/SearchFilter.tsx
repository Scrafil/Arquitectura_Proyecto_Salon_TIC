/**
 * Componente de búsqueda y filtrado moderno.
 */

import { useState, useCallback, useEffect } from 'react';

export interface SearchFilterProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  initialValue?: string;
  debounceMs?: number;
}

export function SearchFilter({
  placeholder = 'Buscar...',
  onSearch,
  initialValue = '',
  debounceMs = 300,
}: SearchFilterProps) {
  const [query, setQuery] = useState(initialValue);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setQuery(value);

      if (debounceTimer) clearTimeout(debounceTimer);
      const timer = setTimeout(() => {
        onSearch(value);
      }, debounceMs);
      setDebounceTimer(timer);
    },
    [onSearch, debounceMs, debounceTimer],
  );

  useEffect(() => {
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [debounceTimer]);

  const handleClear = useCallback(() => {
    setQuery('');
    onSearch('');
  }, [onSearch]);

  return (
    <div className="flex items-center gap-2">
      <input
        type="text"
        className="form-input"
        style={{ maxWidth: '350px', width: '100%' }}
        placeholder={placeholder}
        value={query}
        onChange={handleChange}
      />
      {query && (
        <button
          onClick={handleClear}
          className="btn-icon"
          style={{ padding: 'var(--space-1) var(--space-2)', fontSize: 'var(--text-xs)' }}
        >
          Limpiar
        </button>
      )}
    </div>
  );
}
