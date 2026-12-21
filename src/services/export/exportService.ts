import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRANDING } from '@/config/branding';
import type { BusinessProfile } from '@/types/models';
import { downloadBlob, escapeCsvCell, formatDate } from '@/utils/format';
import { amountInWordsINR, formatINR } from '@/utils/money';

export interface ExportColumn {
  header: string;
  key: string;
  width?: number;
}

export function exportToCSV(
  filename: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[]
): void {
  const headerLine = columns.map((c) => escapeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row[c.key])).join(',')
  );
  const csv = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel(
  filename: string,
  sheetName: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[]
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRANDING.companyName;
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName.slice(0, 31));

  ws.columns = columns.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width ?? 20,
  }));

  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF163D3A' },
  };
  headerRow.alignment = { vertical: 'middle' };
  headerRow.height = 24;

  for (const row of rows) {
    const clean: Record<string, unknown> = {};
    for (const c of columns) {
      clean[c.key] = row[c.key] ?? '';
    }
    ws.addRow(clean);
  }

  ws.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportTableToPDF(params: {
  title: string;
  subtitle?: string;
  filename: string;
  columns: ExportColumn[];
  rows: Record<string, unknown>[];
  businessProfile?: BusinessProfile;
}): void {
  const doc = new jsPDF({ orientation: params.columns.length > 6 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(22, 61, 58);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(params.businessProfile?.businessName ?? BRANDING.productName, 14, 11);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${BRANDING.productTagline}  |  Powered by ${BRANDING.companyName}`,
    14,
    18
  );

  doc.setTextColor(23, 43, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(params.title, 14, 34);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${params.subtitle ?? 'Generated Report'}  •  Generated on ${formatDate(new Date().toISOString())}`,
    14,
    40
  );

  autoTable(doc, {
    startY: 45,
    head: [params.columns.map((c) => c.header)],
    body: params.rows.map((r) => params.columns.map((c) => String(r[c.key] ?? '—').replace(/₹/g, 'Rs. '))),
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [23, 43, 42] },
    headStyles: { fillColor: [22, 61, 58], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 246] },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Page ${data.pageNumber} of ${pageCount}  •  ${BRANDING.shortName} (Demo)`,
        14,
        doc.internal.pageSize.getHeight() - 8
      );
    },
  });

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}

export function generateDocumentPDF(params: {
  docTitle: string;
  docRef: string;
  date: string;
  partyTitle: string;
  partyLines: string[];
  details: { label: string; value: string }[];
  lineItems?: { label: string; value: string }[];
  totalLabel?: string;
  totalPaise?: number;
  notes?: string;
  filename: string;
  businessProfile?: BusinessProfile;
}): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();

  doc.setFillColor(22, 61, 58);
  doc.rect(0, 0, w, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(params.businessProfile?.businessName ?? BRANDING.shortName, 14, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${params.businessProfile?.address ?? 'Salem, Tamil Nadu'}  |  ${params.businessProfile?.phone ?? ''}`,
    14,
    19
  );
  doc.text(`Powered by ${BRANDING.companyName}  •  ${BRANDING.websiteUrl}`, 14, 24.5);

  doc.setTextColor(197, 164, 109);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(params.docTitle.toUpperCase(), w - 14, 12, { align: 'right' });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text(`Ref: ${params.docRef}`, w - 14, 19, { align: 'right' });
  doc.text(`Date: ${formatDate(params.date)}`, w - 14, 24.5, { align: 'right' });

  // Party box
  doc.setDrawColor(226, 232, 229);
  doc.setFillColor(245, 247, 246);
  doc.roundedRect(14, 38, w - 28, 28, 2, 2, 'FD');
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(params.partyTitle.toUpperCase(), 18, 45);
  doc.setTextColor(23, 43, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  params.partyLines.slice(0, 4).forEach((line, idx) => {
    doc.text(line.replace(/₹/g, 'Rs. '), 18, 51 + idx * 5);
  });

  // Key details table
  autoTable(doc, {
    startY: 72,
    head: [['Attribute', 'Details']],
    body: params.details.map((d) => [d.label, d.value.replace(/₹/g, 'Rs. ')]),
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [36, 91, 84], textColor: [255, 255, 255] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 65 } },
  });

  let nextY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120;

  if (params.lineItems && params.lineItems.length > 0) {
    autoTable(doc, {
      startY: nextY + 6,
      head: [['Description', 'Amount']],
      body: params.lineItems.map((li) => [li.label, li.value.replace(/₹/g, 'Rs. ')]),
      theme: 'striped',
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [22, 61, 58], textColor: [255, 255, 255] },
      columnStyles: { 1: { halign: 'right' } },
    });
    nextY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? nextY + 40;
  }

  if (params.totalPaise !== undefined) {
    doc.setFillColor(22, 61, 58);
    doc.rect(14, nextY + 6, w - 28, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(params.totalLabel ?? 'TOTAL AMOUNT', 18, nextY + 13.5);
    doc.text(formatINR(params.totalPaise).replace(/₹/g, 'Rs. '), w - 18, nextY + 13.5, { align: 'right' });

    doc.setTextColor(23, 43, 42);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'italic');
    doc.text(`Amount in words: ${amountInWordsINR(params.totalPaise)}`, 14, nextY + 24);
    nextY += 28;
  }

  if (params.notes) {
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('TERMS & NOTES', 14, nextY + 8);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(params.notes, w - 28);
    doc.text(lines, 14, nextY + 13);
  }

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Note: Demonstration document generated by LEO Real Estate CRM — not a legal or statutory certificate.',
    14,
    doc.internal.pageSize.getHeight() - 10
  );

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}
