import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTable } from '@/hooks/useTable';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { EmptyState } from './States';

export interface Column<T> {
  key: keyof T & string;
  header: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  className?: string;
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
}

const hide = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', lg: 'hidden lg:table-cell', xl: 'hidden xl:table-cell' };

interface Props<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  initialSort?: { key: keyof T; dir: 'asc' | 'desc' };
  empty?: ReactNode;
  highlight?: (row: T) => boolean;
}

/** Sortable, paginated, keyboard-accessible table. */
export function DataTable<T>({ rows, columns, rowKey, onRowClick, pageSize, initialSort, empty, highlight }: Props<T>) {
  const settings = useAppStore((s) => s.settings);
  const t = useTable(rows, { pageSize: pageSize ?? settings.rowsPerPage, initialSort });
  const pad = settings.density === 'compact' ? 'py-1.5' : 'py-2.5';

  if (!rows.length) return <>{empty ?? <EmptyState />}</>;

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line">
              {columns.map((c) => {
                const active = t.sort?.key === c.key;
                return (
                  <th key={c.key} scope="col" className={cn('label whitespace-nowrap px-3 py-2 font-semibold', c.hideBelow && hide[c.hideBelow], c.className)} aria-sort={active ? (t.sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {c.sortable === false ? (
                      c.header
                    ) : (
                      <button className="inline-flex items-center gap-1 uppercase hover:text-fg" onClick={() => t.toggleSort(c.key)}>
                        {c.header}
                        {active ? t.sort!.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <ArrowUpDown size={12} className="opacity-40" />}
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {t.pageRows.map((row) => (
              <tr
                key={rowKey(row)}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={onRowClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onRowClick(row)) : undefined}
                className={cn('border-b border-line/60 transition', onRowClick && 'cursor-pointer hover:bg-card-2 focus:bg-card-2', highlight?.(row) && 'bg-accent/5')}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-3 align-middle text-muted', pad, c.hideBelow && hide[c.hideBelow], c.className)}>
                    {c.render ? c.render(row) : String(row[c.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-3 text-xs text-subtle">
        <span>
          Showing {(t.page - 1) * (pageSize ?? settings.rowsPerPage) + 1}–{Math.min(t.page * (pageSize ?? settings.rowsPerPage), t.total)} of {t.total.toLocaleString()}
        </span>
        <div className="flex items-center gap-1">
          <button className="rounded-md border border-line p-1.5 hover:bg-card-2 disabled:opacity-40" onClick={() => t.setPage(t.page - 1)} disabled={t.page <= 1} aria-label="Previous page">
            <ChevronLeft size={14} />
          </button>
          <span className="px-2">
            Page {t.page} / {t.pageCount}
          </span>
          <button className="rounded-md border border-line p-1.5 hover:bg-card-2 disabled:opacity-40" onClick={() => t.setPage(t.page + 1)} disabled={t.page >= t.pageCount} aria-label="Next page">
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
