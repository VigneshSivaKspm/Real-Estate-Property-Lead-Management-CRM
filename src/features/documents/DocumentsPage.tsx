import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, FileText, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db, nextRefNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import type { DocumentCategory, DocumentRecord } from '@/types/models';
import { createId, formatBytes, formatDate, nowISO, todayISO } from '@/utils/format';

export function DocumentsPage({ expiryOnly = false }: { expiryOnly?: boolean }) {
  const activeUserId = useAppStore((s) => s.activeUserId);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Property');
  const [docType, setDocType] = useState('Patta');
  const [entityLabel, setEntityLabel] = useState('PROP-2026-0001');
  const [expiryDate, setExpiryDate] = useState('');
  const [fileData, setFileData] = useState<{ name: string; size: number; mime: string } | null>(null);

  const docs = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  const filtered = useMemo(() => {
    if (!expiryOnly) return docs;
    const cutoff = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    return docs.filter((d) => d.verificationStatus === 'Expired' || (d.expiryDate && d.expiryDate <= cutoff));
  }, [docs, expiryOnly]);

  const handleUpload = async () => {
    if (!title.trim()) {
      toast.error('Document title is required');
      return;
    }
    const refNo = await nextRefNumber('DOC');
    const ts = nowISO();
    await db.documents.add({
      id: createId(),
      refNo,
      title: title.trim(),
      category,
      documentType: docType,
      entityType: category === 'Booking' ? 'booking' : category === 'Customer' ? 'customer' : 'property',
      entityId: createId(),
      entityLabel,
      fileName: fileData?.name ?? `${docType.toLowerCase()}.pdf`,
      fileSize: fileData?.size ?? 245000,
      mimeType: fileData?.mime ?? 'application/pdf',
      issueDate: todayISO(),
      expiryDate: expiryDate || undefined,
      verificationStatus: 'Pending',
      uploadedById: activeUserId,
      notes: 'Demo metadata stored locally in IndexedDB — not legal verification.',
      createdAt: ts,
      updatedAt: ts,
      createdBy: activeUserId,
      updatedBy: activeUserId,
    });
    toast.success(`Document ${refNo} saved in IndexedDB`);
    setTitle('');
    setModalOpen(false);
  };

  const columns = useMemo<ColumnDef<DocumentRecord, unknown>[]>(
    () => [
      { accessorKey: 'refNo', header: 'Doc ID' },
      { accessorKey: 'title', header: 'Document Name', cell: ({ row }) => <span className="font-semibold">{row.original.title}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'documentType', header: 'Type' },
      { accessorKey: 'entityLabel', header: 'Linked Entity' },
      { accessorKey: 'fileSize', header: 'Size', cell: ({ row }) => formatBytes(row.original.fileSize) },
      { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ row }) => formatDate(row.original.expiryDate) },
      { accessorKey: 'verificationStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.verificationStatus} /> },
      {
        id: 'act',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.verificationStatus === 'Pending' ? (
            <button
              type="button"
              onClick={async () => {
                await db.documents.update(row.original.id, { verificationStatus: 'Verified in demo', updatedAt: nowISO() });
                toast.success('Marked as Verified in demo');
              }}
              className="crm-btn crm-btn-secondary py-1 px-2 text-[11px]"
            >
              <CheckCircle2 className="h-3 w-3" /> Verify
            </button>
          ) : null,
      },
    ],
    []
  );

  return (
    <div>
      <PageHeader
        title={expiryOnly ? 'Document Expiry Alerts' : 'Document Centre'}
        subtitle="Centralized property, customer & booking document vault (demo verification is not legal verification)"
        breadcrumbs={[{ label: 'Documents' }, { label: expiryOnly ? 'Expiry Alerts' : 'All Documents' }]}
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="crm-btn crm-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Upload Document
          </button>
        }
      />

      <DataTable data={filtered} columns={columns} searchPlaceholder="Search document, entity..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Upload Document (IndexedDB)"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="button" onClick={handleUpload} className="crm-btn crm-btn-primary">Save Document</button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="crm-label">Document Title *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="crm-input" placeholder="e.g. Sale Deed Copy" />
          </div>
          <div className="grid gap-3 grid-cols-2">
            <div>
              <label className="crm-label">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)} className="crm-input">
                {['Property', 'Customer', 'Booking', 'Owner', 'Agent', 'Expense'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="crm-label">Document Type</label>
              <input value={docType} onChange={(e) => setDocType(e.target.value)} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">Linked Reference</label>
              <input value={entityLabel} onChange={(e) => setEntityLabel(e.target.value)} className="crm-input" />
            </div>
            <div>
              <label className="crm-label">Expiry Date (Optional)</label>
              <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="crm-input" />
            </div>
          </div>
          <div>
            <label className="crm-label">File (PDF / Image)</label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setFileData({ name: f.name, size: f.size, mime: f.type });
              }}
              className="crm-input text-xs"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function DocumentTemplatesPage() {
  const templates = [
    { name: 'Property Quotation Sheet', desc: 'Cost breakup, discounts, configurable tax & terms' },
    { name: 'Booking Confirmation', desc: 'Customer summary, property details & payment plan' },
    { name: 'Payment Receipt', desc: 'Official branding, amount in words & transaction reference' },
    { name: 'Property Brochure', desc: 'Key specs, pricing & location highlights' },
    { name: 'Reservation Hold Slip', desc: 'Validity date, token advance & release terms' },
  ];
  return (
    <div>
      <PageHeader title="Document Templates" subtitle="Standard branded PDF templates used across LEO Real Estate CRM" breadcrumbs={[{ label: 'Documents' }, { label: 'Templates' }]} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => (
          <div key={t.name} className="crm-card p-4 flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[#8a6a32]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold">{t.name}</div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">{t.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
