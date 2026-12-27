import * as XLSX from 'xlsx';

export function buildSyntheticWorkbookBuffer(options?: {
  headerRowZeroBased?: number;
  headerColZeroBased?: number;
  includeExercisesSheet?: boolean;
}): ArrayBuffer {
  const headerRow = options?.headerRowZeroBased ?? 10; // row 11 in Excel (1-indexed)
  const headerCol = options?.headerColZeroBased ?? 1; // column B
  const includeExercises = options?.includeExercisesSheet ?? true;

  const wb = XLSX.utils.book_new();
  const contactSheet = XLSX.utils.aoa_to_sheet([
    ['Contact Information'],
    ['Synthetic test workbook — not real third-party data.'],
  ]);
  XLSX.utils.book_append_sheet(wb, contactSheet, 'Contact Information');

  if (includeExercises) {
    const ws: XLSX.WorkSheet = {};
    const headers = [
      'Exercise',
      'Short YouTube Demonstration',
      'In-Depth YouTube Explanation',
      'Difficulty Level',
      'Target Muscle Group ',
      'Prime Mover Muscle',
      'Primary Equipment ',
      'Body Region',
    ];

    headers.forEach((h, i) => {
      const addr = XLSX.utils.encode_cell({ r: headerRow, c: headerCol + i });
      ws[addr] = { t: 's', v: h };
    });

    const rows: Array<{
      name: string;
      shortText?: string;
      shortUrl?: string;
      longText?: string;
      longUrl?: string;
      difficulty: string;
      muscle: string;
      primeMover: string;
      equipment: string;
      region: string;
    }> = [
      {
        name: 'Stability Ball Russian Twist',
        shortText: 'Video Demonstration',
        shortUrl: 'https://youtu.be/5jDEulwWs04?si=abc123',
        longText: 'Video Explanation',
        longUrl: 'https://www.youtube.com/watch?v=Sa4ZWmnSC5o',
        difficulty: 'Intermediate',
        muscle: 'Abdominals ',
        primeMover: 'Obliques',
        equipment: 'Stability Ball',
        region: 'Core',
      },
      {
        name: 'Bodyweight Side Plank',
        shortText: 'Video Demonstration',
        shortUrl: 'https://www.youtube.com/shorts/ncpMkhXAykg',
        difficulty: 'Beginner',
        muscle: 'Abdominals',
        primeMover: 'Obliques',
        equipment: 'Bodyweight',
        region: 'Core',
      },
      {
        name: 'Kettlebell Suitcase Carry',
        difficulty: 'Novice',
        muscle: 'Forearms',
        primeMover: 'Grip',
        equipment: 'Kettlebell',
        region: 'Full Body',
      },
      {
        name: 'Double Kettlebell Overhead Press',
        shortText: 'Video Demonstration',
        shortUrl: 'https://youtu.be/tU-WZsouVjo',
        difficulty: 'Advanced',
        muscle: 'Shoulders',
        primeMover: 'Deltoids',
        equipment: 'Kettlebell',
        region: 'Upper Body',
      },
      // Duplicate name must NOT be dropped
      {
        name: 'Double Kettlebell Overhead Press',
        difficulty: 'Expert',
        muscle: 'Shoulders',
        primeMover: 'Deltoids',
        equipment: 'Kettlebell',
        region: 'Upper Body',
      },
      // Unknown values + untranslatable exercise name
      {
        name: 'Mystic Dragon Flamingo Hop',
        shortText: 'Video Demonstration',
        shortUrl: 'https://malicious.example.com/watch?v=5jDEulwWs04',
        difficulty: 'Mythic Tier',
        muscle: 'Trapezius ',
        primeMover: 'Unknown',
        equipment: 'Quantum Ring',
        region: 'Space Body',
      },
      // Wall Sit & Dead Hang (time-based)
      {
        name: 'Bodyweight Wall Sit',
        difficulty: 'Beginner',
        muscle: 'Quadriceps',
        primeMover: 'Quads',
        equipment: 'Bodyweight',
        region: 'Lower Body',
      },
      {
        name: 'Pull Up Bar Dead Hang',
        difficulty: 'Beginner',
        muscle: 'Back',
        primeMover: 'Lats',
        equipment: 'Pull Up Bar',
        region: 'Upper Body',
      },
    ];

    rows.forEach((row, idx) => {
      const r = headerRow + 1 + idx;
      const setCell = (offset: number, value: string, link?: string) => {
        const addr = XLSX.utils.encode_cell({ r, c: headerCol + offset });
        const cell: XLSX.CellObject = { t: 's', v: value };
        if (link) {
          cell.l = { Target: link };
        }
        ws[addr] = cell;
      };
      setCell(0, row.name);
      if (row.shortText) setCell(1, row.shortText, row.shortUrl);
      if (row.longText) setCell(2, row.longText, row.longUrl);
      setCell(3, row.difficulty);
      setCell(4, row.muscle);
      setCell(5, row.primeMover);
      setCell(6, row.equipment);
      setCell(7, row.region);
    });

    ws['!ref'] = XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: headerRow + rows.length, c: headerCol + headers.length - 1 },
    });

    XLSX.utils.book_append_sheet(wb, ws, 'Exercises');
  }

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return out;
}
