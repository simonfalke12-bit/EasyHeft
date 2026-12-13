// Echte PDF-Datei (Text, nicht Bild) für Wochen-, Monats- und Gesamtnachweis.
// Wird nur beim Klick geladen, damit die App schnell startet.
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { NAMES7, fmtNum, today, trainingInfo } from './dates';
import { fmtStamp, lehrjahrAt, type WeekInfo } from './model';
import type { Profile } from './types';

// Die eingebaute PDF-Schrift kennt Umlaute und ß, aber keine typografischen Sonderzeichen.
const clean = (s: string) => s
  .replace(/[–—]/g, '-').replace(/[„“”]/g, '"').replace(/[‚‘’]/g, "'")
  .replace(/…/g, '...').replace(/ /g, ' ').replace(/[^\n\x20-\xFF]/g, '');
const BLUE: [number, number, number] = [29, 78, 216];
const GREY: [number, number, number] = [74, 86, 114];
const GREEN: [number, number, number] = [20, 83, 45];

export async function makePdf({ title, cover, profile, weeks }: { title: string; cover: boolean; profile: Profile; weeks: WeekInfo[] }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 16;
  const name = clean((profile.first_name + ' ' + profile.last_name).trim());
  const t = profile.start_date && profile.duration_months ? trainingInfo(profile.start_date, profile.duration_months) : null;
  doc.setProperties({ title: clean(title + ' - ' + name), creator: 'EasyHeft' });
  let first = true;
  const newPage = () => { if (!first) doc.addPage(); first = false; };

  if (cover) {
    newPage();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(17, 24, 39);
    doc.text('Ausbildungsnachweise', M, 34);
    doc.setDrawColor(...BLUE); doc.setLineWidth(0.8); doc.line(M, 39, W - M, 39);
    const open = weeks.filter((w) => w.open > 0).length;
    autoTable(doc, {
      startY: 48, margin: { left: M, right: M }, theme: 'plain',
      styles: { fontSize: 11, cellPadding: 3, textColor: [17, 24, 39] },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55, textColor: GREY } },
      body: [
        ['Name', name],
        ['Ausbildungsberuf', profile.beruf ?? ''],
        ['Ausbildungsbetrieb', profile.betrieb ?? ''],
        ['Ausbilder/in', profile.ausbilder_name ?? ''],
        ['Ausbildungszeit', t?.period ?? ''],
        ['Zuständige Stelle', profile.kammer === 'IHK' ? 'Industrie- und Handelskammer' : 'Handwerkskammer'],
        ['Enthaltene Wochen', weeks.length ? `${weeks.length} (KW ${weeks[0].kw} bis KW ${weeks[weeks.length - 1].kw}), davon ${weeks.length - open} vollständig` : '0'],
        ['Erstellt am', fmtNum(today())],
      ].map((r) => r.map(clean)),
    });
  }

  for (const w of weeks) {
    newPage();
    const last = w.days[w.days.length - 1]?.day ?? w.monday;
    doc.setTextColor(17, 24, 39); doc.setFontSize(11);
    doc.setFont('helvetica', 'bold'); doc.text(`Ausbildungsnachweis Nr. ${w.nr}`, M, 20);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text(`Woche vom ${fmtNum(w.monday)} bis ${fmtNum(last)} (KW ${w.kw})`, M, 25.5);
    doc.text(name, W - M, 20, { align: 'right' });
    doc.text(clean(`${profile.beruf ?? ''}${t ? ' · ' + lehrjahrAt(profile, w.monday) + '. Ausbildungsjahr' : ''}`), W - M, 25.5, { align: 'right' });
    doc.setDrawColor(...BLUE); doc.setLineWidth(0.6); doc.line(M, 29, W - M, 29);
    let y = 34;
    if (w.site) { doc.setFontSize(10); doc.setTextColor(...GREY); doc.text(clean('Baustelle / Einsatzort: ' + w.site), M, y + 1); y += 6; }

    const body = w.days.map((d) => [
      clean(`${NAMES7[d.i]}\n${fmtNum(d.day).slice(0, 6)}\n${d.entry?.place ?? 'Betrieb'}`),
      clean(d.absent ? (d.entry?.place ?? '') : d.entry?.text || '(noch offen)'),
      d.absent ? '-' : d.entry ? String(d.entry.hours).replace('.', ',') : '',
    ]);
    body.push(['', 'Summe', String(w.hours).replace('.', ',')]);
    autoTable(doc, {
      startY: y, margin: { left: M, right: M }, theme: 'grid',
      head: [['Tag', 'Ausgeführte Tätigkeiten, Unterricht, Unterweisungen', 'Std.']].map((r) => r.map(clean)),
      body,
      styles: { fontSize: 10, cellPadding: 2.6, lineColor: [203, 213, 225], lineWidth: 0.2, textColor: [17, 24, 39], valign: 'top' },
      headStyles: { fillColor: [238, 242, 255], textColor: [17, 24, 39], fontStyle: 'bold', fontSize: 9 },
      columnStyles: { 0: { cellWidth: 30 }, 2: { cellWidth: 16, halign: 'center' } },
      didParseCell: (c) => {
        if (c.section !== 'body') return;
        if (c.row.index === body.length - 1) { c.cell.styles.fontStyle = 'bold'; if (c.column.index === 1) c.cell.styles.halign = 'right'; }
        else if (c.column.index === 1 && String(c.cell.raw) === '(noch offen)') { c.cell.styles.textColor = [154, 52, 18]; c.cell.styles.fontStyle = 'italic'; }
        else if (c.column.index === 0) c.cell.styles.minCellHeight = 22;
      },
    });

    // Unterschriften
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let sy = ((doc as any).lastAutoTable?.finalY ?? 200) + 24;
    if (sy > 280) { doc.addPage(); sy = 40; }
    const half = (W - 2 * M - 12) / 2;
    doc.setDrawColor(74, 86, 114); doc.setLineWidth(0.3);
    doc.line(M, sy, M + half, sy); doc.line(M + half + 12, sy, W - M, sy);
    doc.setFontSize(8.5); doc.setTextColor(...GREY);
    doc.text('Datum, Unterschrift Auszubildende/r', M, sy + 4.5);
    doc.text('Datum, Unterschrift Ausbilder/in', M + half + 12, sy + 4.5);
    if (w.status === 'bestaetigt') {
      doc.setTextColor(...GREEN); doc.setFontSize(8.5);
      doc.text(clean(`Digital bestätigt${w.reviewedBy ? ' von ' + w.reviewedBy : ''}${w.reviewedAt ? ' am ' + fmtStamp(w.reviewedAt) : ''} (EasyHeft)`), M + half + 12, sy - 3);
    }
  }

  // Fußzeile auf jeder Seite
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(148, 163, 184);
    doc.text('Erstellt mit EasyHeft', M, 290);
    doc.text(`Seite ${i} von ${n}`, W - M, 290, { align: 'right' });
  }

  // Dateiname ohne Umlaute: manche Browser verwerfen ihn sonst
  const file = clean(title + ' - ' + name).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
    .replace(/[^A-Za-z0-9 ._-]/g, '').replace(/\s+/g, ' ').trim() + '.pdf';
  await savePdf(doc.output('blob'), file);
}

async function savePdf(blob: Blob, filename: string) {
  const f = new File([blob], filename, { type: 'application/pdf' });
  const touch = navigator.maxTouchPoints > 1;
  // iPad/Handy: Teilen-Menü (In Dateien sichern, Mail, AirDrop). PC: normaler Download.
  if (touch && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: filename }); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
