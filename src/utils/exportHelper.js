import * as XLSX from 'xlsx';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  PageOrientation,
  ShadingType,
  BorderStyle,
} from 'docx';
import { saveAs } from 'file-saver';

// Daftar nomor kriteria Syarat Mutu 3 (Usulan SNI 8152:2025)
const MUTU_3_NOS = new Set([
  '2', '3', '4', '4a', '4b', '4c', '4d',
  '11', '16', '17', '18', '22', '25', '26',
  '32', '33', '35', '36', '37', '38', '43', '44', '45', '47',
  '50', '51', '53', '54', '56', '57', '58'
]);

function checkMutu3(no) {
  return MUTU_3_NOS.has(String(no));
}

// Hapus teks "(Klausul ...)" yang menempel di nama kriteria agar tidak duplikat dengan norma
function cleanNamaKriteria(nama) {
  if (!nama) return '-';
  return String(nama)
    .replace(/\s*\(Klausul\s+[^)]+\)/gi, '')
    .trim();
}

// Pangkas frasa berulang "pada SNI 8152:2021" / "pada SNI 8152:2025"
export function cleanNormaText(text) {
  if (!text) return '-';
  return String(text)
    .replace(/\s*(pada|sesuai|dalam|di)\s+SNI\s*8152\s*:\s*20(21|25)/gi, '')
    .replace(/\s*SNI\s*8152\s*:\s*20(21|25)/gi, '')
    .replace(/\s+,/g, ',')
    .replace(/\s+\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// ==========================================
// 1. EXPORT KE EXCEL (.XLSX)
// ==========================================
export function exportToExcel(activeMenu, filteredKriteria, masterData) {
  const wb = XLSX.utils.book_new();

  if (activeMenu === '2021' || activeMenu === '2025') {
    const vKey = activeMenu === '2021' ? 'v2021' : 'v2025';
    const versiLabel = activeMenu === '2021' ? 'SNI 8152:2021' : 'SNI 8152:2025';

    const rowsPersyaratan = filteredKriteria.map((item) => {
      const d = item[vKey];
      const baseRow = {
        No: item.no,
        Kategori: item.kategori,
        Kriteria: cleanNamaKriteria(item.nama),
        Klausul: d.klausul || '-',
        'Tipe I (>750)': d.t1 || '-',
        'Tipe II (501-750)': d.t2 || '-',
        'Tipe III (250-500)': d.t3 || '-',
        'Tipe IV (<250)': d.t4 || '-',
        'Tingkat Kesesuaian': d.tingkat || '-',
      };
      if (activeMenu === '2025') {
        baseRow['Skema Mutu 3'] = checkMutu3(item.no) ? 'Ya (Mutu 3)' : '-';
      }
      baseRow['Norma Penilaian'] = cleanNormaText(d.norma);
      return baseRow;
    });

    const ws1 = XLSX.utils.json_to_sheet(rowsPersyaratan);
    ws1['!cols'] = activeMenu === '2025'
      ? [
          { wch: 6 }, { wch: 22 }, { wch: 32 }, { wch: 10 },
          { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 },
          { wch: 18 }, { wch: 14 }, { wch: 48 },
        ]
      : [
          { wch: 6 }, { wch: 22 }, { wch: 32 }, { wch: 10 },
          { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 },
          { wch: 18 }, { wch: 48 },
        ];
    XLSX.utils.book_append_sheet(wb, ws1, 'Persyaratan dan Norma');

    const sopList = activeMenu === '2021' ? masterData.sop_2021 : masterData.sop_2025;
    const rowsSop = sopList.map((s, idx) => ({
      No: idx + 1,
      'Prosedur Kerja (SOP)': s.replace(/^\d+\.\s*/, ''),
    }));
    const ws2 = XLSX.utils.json_to_sheet(rowsSop);
    ws2['!cols'] = [{ wch: 6 }, { wch: 85 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Daftar SOP');

    const rowsDef = masterData.definisi.map((d) => ({
      Klausul: activeMenu === '2021' ? d.k2021 : d.k2025,
      Istilah: d.istilah,
      Definisi: d.arti,
    }));
    const ws3 = XLSX.utils.json_to_sheet(rowsDef);
    ws3['!cols'] = [{ wch: 10 }, { wch: 35 }, { wch: 75 }];
    XLSX.utils.book_append_sheet(wb, ws3, 'Istilah dan Definisi');

    XLSX.writeFile(wb, `${versiLabel.replace(':', '-')}_Pasar_Rakyat.xlsx`);
  } else {
    const rowsCompare = [];
    filteredKriteria.forEach((item) => {
      const namaBersih = cleanNamaKriteria(item.nama);
      rowsCompare.push({
        No: item.no,
        Kategori: item.kategori,
        Kriteria: namaBersih,
        Versi: '2021',
        Klausul: item.v2021.berlaku ? item.v2021.klausul : '-',
        'Tipe I (>750)': item.v2021.berlaku ? item.v2021.t1 : item.v2021.catatan,
        'Tipe II (501-750)': item.v2021.berlaku ? item.v2021.t2 : '',
        'Tipe III (250-500)': item.v2021.berlaku ? item.v2021.t3 : '',
        'Tipe IV (<250)': item.v2021.berlaku ? item.v2021.t4 : '',
        'Tingkat Kesesuaian': item.v2021.berlaku ? item.v2021.tingkat : '-',
        'Skema Mutu 3': '-',
        'Norma Penilaian': item.v2021.berlaku ? cleanNormaText(item.v2021.norma) : '-',
      });
      rowsCompare.push({
        No: item.no,
        Kategori: item.kategori,
        Kriteria: namaBersih,
        Versi: '2025',
        Klausul: item.v2025.berlaku ? item.v2025.klausul : '-',
        'Tipe I (>750)': item.v2025.berlaku ? item.v2025.t1 : item.v2025.catatan,
        'Tipe II (501-750)': item.v2025.berlaku ? item.v2025.t2 : '',
        'Tipe III (250-500)': item.v2025.berlaku ? item.v2025.t3 : '',
        'Tipe IV (<250)': item.v2025.berlaku ? item.v2025.t4 : '',
        'Tingkat Kesesuaian': item.v2025.berlaku ? item.v2025.tingkat : '-',
        'Skema Mutu 3': item.v2025.berlaku && checkMutu3(item.no) ? 'Ya (Mutu 3)' : '-',
        'Norma Penilaian': item.v2025.berlaku ? cleanNormaText(item.v2025.norma) : '-',
      });
    });

    const ws = XLSX.utils.json_to_sheet(rowsCompare);
    ws['!cols'] = [
      { wch: 6 }, { wch: 22 }, { wch: 30 }, { wch: 8 }, { wch: 10 },
      { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 20 },
      { wch: 18 }, { wch: 14 }, { wch: 48 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Perbandingan 2021 vs 2025');
    XLSX.writeFile(wb, 'Perbandingan_SNI_8152_2021_vs_2025.xlsx');
  }
}

// ==========================================
// 2. EXPORT KE WORD (.DOCX)
// ==========================================
function makeCell(text, options = {}) {
  const {
    bold = false,
    bg = null,
    align = AlignmentType.LEFT,
    colSpan = 1,
    color = '000000',
    subBadge = null,
  } = options;

  const paragraphs = [
    new Paragraph({
      alignment: align,
      children: [
        new TextRun({
          text: String(text || '-'),
          bold,
          color,
          size: 18,
          font: 'Calibri',
        }),
      ],
    }),
  ];

  if (subBadge) {
    paragraphs.push(
      new Paragraph({
        alignment: align,
        spacing: { before: 40 },
        children: [
          new TextRun({
            text: subBadge,
            bold: true,
            color: '047857',
            size: 16,
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  return new TableCell({
    columnSpan: colSpan,
    shading: bg ? { fill: bg, type: ShadingType.CLEAR } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: paragraphs,
  });
}

export async function exportToWord(activeMenu, filteredKriteria, masterData) {
  const isCompare = activeMenu === 'compare';
  const titleText = isCompare
    ? 'TABEL PERBANDINGAN PERSYARATAN DAN KLASIFIKASI TINGKAT KESESUAIAN SNI 8152:2021 DAN SNI 8152:2025'
    : `PERSYARATAN DAN NORMA PENILAIAN PASAR RAKYAT — SNI 8152:${activeMenu}`;

  const tableRows = [];

  if (!isCompare) {
    const vKey = activeMenu === '2021' ? 'v2021' : 'v2025';
    tableRows.push(
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('No', { bold: true, bg: '0F2942', color: 'FFFFFF', align: AlignmentType.CENTER }),
          makeCell('Kriteria', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tipe I (>750)', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tipe II (501-750)', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tipe III (250-500)', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tipe IV (<250)', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tingkat Kesesuaian', { bold: true, bg: '0F2942', color: 'FFFFFF', align: AlignmentType.CENTER }),
          makeCell('Norma Penilaian', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
        ],
      })
    );

    filteredKriteria.forEach((item) => {
      const d = item[vKey];
      const isMutu3 = activeMenu === '2025' && checkMutu3(item.no);
      tableRows.push(
        new TableRow({
          children: [
            makeCell(item.no, { align: AlignmentType.CENTER }),
            makeCell(cleanNamaKriteria(item.nama), { bold: true }),
            makeCell(d.t1),
            makeCell(d.t2),
            makeCell(d.t3),
            makeCell(d.t4),
            makeCell(d.tingkat, {
              bold: true,
              align: AlignmentType.CENTER,
              subBadge: isMutu3 ? '[Mutu 3]' : null,
            }),
            makeCell(cleanNormaText(d.norma)),
          ],
        })
      );
    });
  } else {
    tableRows.push(
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('No', { bold: true, bg: '0F2942', color: 'FFFFFF', align: AlignmentType.CENTER }),
          makeCell('Kriteria', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Versi', { bold: true, bg: '0F2942', color: 'FFFFFF', align: AlignmentType.CENTER }),
          makeCell('Tipe I', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tipe II', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tipe III', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tipe IV', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
          makeCell('Tingkat Kesesuaian', { bold: true, bg: '0F2942', color: 'FFFFFF', align: AlignmentType.CENTER }),
          makeCell('Norma Penilaian', { bold: true, bg: '0F2942', color: 'FFFFFF' }),
        ],
      })
    );

    filteredKriteria.forEach((item) => {
      const isMutu3 = checkMutu3(item.no);
      const namaBersih = cleanNamaKriteria(item.nama);

      if (item.v2021.berlaku) {
        tableRows.push(
          new TableRow({
            children: [
              makeCell(item.no, { align: AlignmentType.CENTER }),
              makeCell(namaBersih, { bold: true }),
              makeCell('2021', { bold: true, bg: 'E2E8F0', align: AlignmentType.CENTER }),
              makeCell(item.v2021.t1),
              makeCell(item.v2021.t2),
              makeCell(item.v2021.t3),
              makeCell(item.v2021.t4),
              makeCell(item.v2021.tingkat, { bold: true, align: AlignmentType.CENTER }),
              makeCell(cleanNormaText(item.v2021.norma)),
            ],
          })
        );
      } else {
        tableRows.push(
          new TableRow({
            children: [
              makeCell(item.no, { align: AlignmentType.CENTER }),
              makeCell(namaBersih, { bold: true }),
              makeCell('2021', { bold: true, bg: 'E2E8F0', align: AlignmentType.CENTER }),
              makeCell(item.v2021.catatan, { colSpan: 6, bg: 'F1F5F9' }),
            ],
          })
        );
      }

      if (item.v2025.berlaku) {
        tableRows.push(
          new TableRow({
            children: [
              makeCell(''),
              makeCell(''),
              makeCell('2025', { bold: true, bg: 'CCFBF1', align: AlignmentType.CENTER }),
              makeCell(item.v2025.t1),
              makeCell(item.v2025.t2),
              makeCell(item.v2025.t3),
              makeCell(item.v2025.t4),
              makeCell(item.v2025.tingkat, {
                bold: true,
                align: AlignmentType.CENTER,
                subBadge: isMutu3 ? '[Mutu 3]' : null,
              }),
              makeCell(cleanNormaText(item.v2025.norma)),
            ],
          })
        );
      } else {
        tableRows.push(
          new TableRow({
            children: [
              makeCell(''),
              makeCell(''),
              makeCell('2025', { bold: true, bg: 'CCFBF1', align: AlignmentType.CENTER }),
              makeCell(item.v2025.catatan, { colSpan: 6, bg: 'FFF1F2' }),
            ],
          })
        );
      }
    });
  }

  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({ text: titleText, bold: true, size: 24, font: 'Calibri' }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: 'Referensi SNI 8152:2021 dan SNI 8152:2025 — Disusun untuk keperluan referensi kerja pribadi (bukan publikasi resmi instansi). Acuan resmi tetap merujuk pada naskah standar yang ditetapkan oleh Badan Standardisasi Nasional (BSN).',
          size: 16,
          italics: true,
          color: '475569',
          font: 'Calibri',
        }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
        left: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
        right: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      },
      rows: tableRows,
    }),
  ];

  if (!isCompare) {
    const sopList = activeMenu === '2021' ? masterData.sop_2021 : masterData.sop_2025;
    const sopHeading =
      activeMenu === '2021'
        ? 'LAMPIRAN: DAFTAR 14 PROSEDUR KERJA / SOP DALAM 4 RUANG LINGKUP (SNI 8152:2021)'
        : 'LAMPIRAN: DAFTAR 13 PROSEDUR KERJA / SOP WAJIB (SNI 8152:2025)';

    children.push(
      new Paragraph({
        spacing: { before: 300, after: 120 },
        children: [
          new TextRun({
            text: sopHeading,
            bold: true,
            size: 22,
            font: 'Calibri',
          }),
        ],
      })
    );
    sopList.forEach((sop) => {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [new TextRun({ text: sop, size: 20, font: 'Calibri' })],
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const fileName = isCompare
    ? 'Perbandingan_SNI_8152_2021_vs_2025.docx'
    : `SNI_8152_${activeMenu}_Pasar_Rakyat.docx`;
  saveAs(blob, fileName);
}