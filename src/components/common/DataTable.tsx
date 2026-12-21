import { useMemo, useState, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/utils/cn';
import { exportToCSV, exportToExcel, type ExportColumn } from '@/services/export/exportService';
import { EmptyState } from './EmptyState';
import { toast } from 'sonner';

interface DataTableProps<T extends object> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchPlaceholder?: string;
  exportFilename?: string;
  exportColumns?: ExportColumn[];
  mapExportRow?: (row: T) => Record<string, unknown>;
  toolbarExtra?: ReactNode;
  bulkActions?: (selectedRows: T[], clearSelection: () => void) => ReactNode;
  onRowClick?: (row: T) => void;
  initialPageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportFilename,
  exportColumns,
  mapExportRow,
  toolbarExtra,
  bulkActions,
  onRowClick,
  initialPageSize = 15,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search or filter criteria, or add a new record.',
}: DataTableProps<T>) {
  const tableDensity = useAppStore((s) => s.tableDensity);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const tableColumns = useMemo<ColumnDef<T, unknown>[]>(() => {
    if (!bulkActions) return columns;
    const selectCol: ColumnDef<T, unknown> = {
      id: '__select__',
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Select all rows"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
          className="h-3.5 w-3.5 rounded accent-[var(--primary)]"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label="Select row"
          checked={row.getIsSelected()}
          onClick={(e) => e.stopPropagation()}
          onChange={row.getToggleSelectedHandler()}
          className="h-3.5 w-3.5 rounded accent-[var(--primary)]"
        />
      ),
      enableSorting: false,
      size: 36,
    };
    return [selectCol, ...columns];
  }, [columns, bulkActions]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: { sorting, globalFilter, rowSelection },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: initialPageSize } },
  });

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const filteredRows = table.getFilteredRowModel().rows.map((r) => r.original);

  const handleCSVExport = () => {
    if (!exportColumns || !mapExportRow) return;
    const rowsToExport = (selectedRows.length > 0 ? selectedRows : filteredRows).map(mapExportRow);
    exportToCSV(exportFilename ?? 'leo-crm-export', exportColumns, rowsToExport);
    toast.success(`Exported ${rowsToExport.length} record(s) to CSV`);
  };

  const handleExcelExport = async () => {
    if (!exportColumns || !mapExportRow) return;
    const rowsToExport = (selectedRows.length > 0 ? selectedRows : filteredRows).map(mapExportRow);
    await exportToExcel(exportFilename ?? 'leo-crm-export', 'Data', exportColumns, rowsToExport);
    toast.success(`Exported ${rowsToExport.length} record(s) to Excel`);
  };

  const padClass = tableDensity === 'compact' ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm';

  return (
    <div className="crm-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 border-b border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="crm-input pl-8 py-1.5 text-xs"
            />
          </div>
          {toolbarExtra}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedRows.length > 0 && bulkActions && (
            <div className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]">
              <span>{selectedRows.length} selected</span>
              {bulkActions(selectedRows, () => setRowSelection({}))}
            </div>
          )}
          {exportColumns && mapExportRow && (
            <>
              <button type="button" onClick={handleCSVExport} className="crm-btn crm-btn-secondary py-1.5 px-2.5 text-xs">
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button type="button" onClick={handleExcelExport} className="crm-btn crm-btn-secondary py-1.5 px-2.5 text-xs">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="bg-[var(--surface-muted)]/70 border-b border-[var(--border)]">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'whitespace-nowrap px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] select-none',
                        canSort && 'cursor-pointer hover:text-[var(--text-primary)]'
                      )}
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={tableColumns.length} className="p-4">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-[var(--surface-muted)]/60',
                    onRowClick && 'cursor-pointer',
                    row.getIsSelected() && 'bg-[var(--accent-soft)]/50'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cn(padClass, 'align-middle text-[var(--text-primary)]')}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-2 border-t border-[var(--border)] px-3 py-2.5 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex items-center gap-2">
          <span>
            Showing{' '}
            <strong className="text-[var(--text-primary)] tabular-nums">
              {table.getRowModel().rows.length === 0
                ? 0
                : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            </strong>
            –
            <strong className="text-[var(--text-primary)] tabular-nums">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                filteredRows.length
              )}
            </strong>{' '}
            of <strong className="text-[var(--text-primary)] tabular-nums">{filteredRows.length}</strong>
          </span>
          <select
            aria-label="Rows per page"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-xs text-[var(--text-primary)]"
          >
            {[10, 15, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            className="crm-btn crm-btn-secondary py-1 px-2 text-xs"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-2 tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <button
            type="button"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            className="crm-btn crm-btn-secondary py-1 px-2 text-xs"
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
