// Client-side stand-ins for the server PDFKit / json2csv engine (spec §3.1, §4.2, §4.3, §4.5).
// When the backend lands, swap these for downloads of the server-rendered files.

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatGBP, KLARNA_LABELS, vatOf } from './formatters';
import { fmtDate, fmtDateTime } from './time';
import logoUrl from '../assets/localworkman-logo.png';

const triggerDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const csvCell = (v) => {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * columns: [{ key, label, value?: (row) => any }]
 */
export const downloadCSV = (rows, columns, filename) => {
  const head = columns.map((c) => csvCell(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => csvCell(c.value ? c.value(r) : r[c.key])).join(','));
  // BOM so Excel opens £ and non-Latin names correctly
  triggerDownload(new Blob(['﻿' + [head, ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' }), filename);
};

// ---------- PDF helpers ----------

const INK = [10, 37, 64];
const MUTED = [89, 105, 125];
const ACCENT = [83, 58, 253];

// The brand logo, loaded once so it is ready by the time someone clicks a PDF download
const logoImg = typeof Image !== 'undefined' ? new Image() : null;
if (logoImg) logoImg.src = logoUrl;

const pdfHeader = (doc, title, subtitle) => {
  if (logoImg?.complete && logoImg.naturalWidth) {
    // Tight-cropped lockup (aspect 4.77:1); 150pt wide keeps the wordmark legible
    doc.addImage(logoImg, 'PNG', 40, 26, 150, 150 / 4.77);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...ACCENT);
    doc.text('Local Workman', 40, 44);
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text('Local Workman Ltd, registered in England & Wales', 40, 70);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...INK);
  doc.text(title, 40, 102);
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text(subtitle, 40, 120);
  }
  return 138;
};

// Strip characters the built-in PDF fonts cannot draw
const safe = (s) => String(s ?? '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/[^\x20-\x7E£\n]/g, '');

const tableTheme = {
  styles: { font: 'helvetica', fontSize: 9, textColor: INK, cellPadding: 6, lineColor: [227, 232, 238], lineWidth: 0 },
  headStyles: { fillColor: [246, 249, 252], textColor: INK, fontStyle: 'bold' },
  bodyStyles: { lineWidth: { bottom: 0.5 } },
  margin: { left: 40, right: 40 },
};

export const downloadTablePDF = ({ title, subtitle, columns, rows, filename }) => {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: columns.length > 6 ? 'landscape' : 'portrait' });
  const y = pdfHeader(doc, safe(title), safe(subtitle || `Generated ${fmtDateTime(new Date().toISOString())}`));
  autoTable(doc, {
    ...tableTheme,
    startY: y,
    head: [columns.map((c) => safe(c.label))],
    body: rows.map((r) => columns.map((c) => safe(c.value ? c.value(r) : r[c.key]))),
  });
  doc.save(filename);
};

/** Full job dossier: terms, quote history, timeline, transcript, payment (spec §4.2) */
export const downloadJobDossierPDF = (job) => {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = pdfHeader(doc, `Job dossier ${job.id}`, safe(`${job.title} | ${job.stage}`));

  autoTable(doc, {
    ...tableTheme,
    startY: y,
    head: [['Detail', 'Value']],
    body: [
      ['Customer', job.customer],
      ['Trader', job.traderName],
      ['Category', job.category],
      ['Address', `${job.address || ''} ${job.postcode || ''}`],
      ['Urgency', job.urgency],
      ['Requested', fmtDateTime(job.createdAt)],
      ['Agreed total', job.proposal ? formatGBP(job.proposal.total) : 'Not agreed'],
      ['Arrival', job.proposal?.arrival || job.preferredWindow],
      ['Invoice', job.invoice ? `${job.invoice.number} (${job.invoice.status})` : 'None'],
      ['Klarna', job.klarna?.status === 'PAID' ? `${KLARNA_LABELS[job.klarna.option]} | ${job.klarna.ref}` : 'Unpaid'],
    ].map((r) => r.map(safe)),
  });

  if (job.quoteHistory?.length) {
    autoTable(doc, {
      ...tableTheme,
      startY: doc.lastAutoTable.finalY + 20,
      head: [['Quote history', 'By', 'Total', 'When']],
      body: job.quoteHistory.map((q) => [`v${q.version} ${q.type}`, q.by, formatGBP(q.total), fmtDateTime(q.at)].map(safe)),
    });
  }

  autoTable(doc, {
    ...tableTheme,
    startY: doc.lastAutoTable.finalY + 20,
    head: [['Timestamp', 'From', 'Message transcript']],
    body: job.messages.map((m) => [fmtDateTime(m.at), m.author, m.text].map(safe)),
    columnStyles: { 0: { cellWidth: 90 }, 1: { cellWidth: 120 } },
  });

  doc.save(`${job.id}-dossier.pdf`);
};

/** VAT invoice for a completed job (spec §4.3, HMRC-style breakdown) */
export const downloadInvoicePDF = (job, trader, vatRate = 20) => {
  if (!job.invoice) return;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const y = pdfHeader(doc, `VAT invoice ${job.invoice.number}`, `Issued ${fmtDate(job.invoice.issuedAt)} | Due ${fmtDate(job.invoice.dueAt)}`);
  const gross = job.invoice.amount;
  const vat = vatRate === 20 ? vatOf(gross) : (gross * vatRate) / (100 + vatRate);
  autoTable(doc, {
    ...tableTheme,
    startY: y,
    head: [['From', 'Bill to']],
    body: [[safe(`${trader?.name || job.traderName}\n${trader?.area || ''}\n${trader?.cert || ''}`), safe(`${job.customer}\n${job.address || ''}\n${job.postcode || ''}`)]],
  });
  autoTable(doc, {
    ...tableTheme,
    startY: doc.lastAutoTable.finalY + 20,
    head: [['Description', 'Amount']],
    body: [
      [safe(job.title), formatGBP(job.proposal?.base ?? gross)],
      ...(job.proposal?.parts ? [['Parts & materials', formatGBP(job.proposal.parts)]] : []),
      ['Net', formatGBP(gross - vat)],
      [`VAT at ${vatRate}%`, formatGBP(vat)],
      ['Total (inc. VAT)', formatGBP(gross)],
    ],
    columnStyles: { 1: { halign: 'right' } },
  });
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(
    safe(job.klarna?.status === 'PAID' ? `Paid via Klarna (${KLARNA_LABELS[job.klarna.option]}), ref ${job.klarna.ref}` : 'Payable in-platform via Klarna: Pay now, Pay in 30 days or Pay in 3.'),
    40,
    doc.lastAutoTable.finalY + 24
  );
  doc.save(`${job.invoice.number}.pdf`);
};

// Common CSV columns for job lists
export const JOB_CSV_COLUMNS = [
  { key: 'id', label: 'Job ID' },
  { key: 'title', label: 'Title' },
  { key: 'category', label: 'Category' },
  { key: 'customer', label: 'Customer' },
  { key: 'traderName', label: 'Trader' },
  { key: 'postcode', label: 'Postcode' },
  { key: 'stage', label: 'Stage' },
  { label: 'Agreed total (GBP)', value: (j) => (j.proposal?.status === 'LOCKED' ? j.proposal.total.toFixed(2) : '') },
  { label: 'Invoice', value: (j) => j.invoice?.number || '' },
  { label: 'Klarna status', value: (j) => j.klarna?.status || '' },
  { label: 'Klarna ref', value: (j) => j.klarna?.ref || '' },
  { label: 'Created', value: (j) => j.createdAt },
  { label: 'Updated', value: (j) => j.updatedAt },
];
