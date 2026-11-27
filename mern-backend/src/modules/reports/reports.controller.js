import PDFDocument from 'pdfkit';
import { q } from '../../config/db.js';

function toCsvCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers, rows) {
  const lines = [headers.map(toCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(toCsvCell).join(','));
  }
  return lines.join('\r\n');
}

export async function getDashboardStats(_req, res) {
  try {
    const [equipTotals] = await q(
      `SELECT COUNT(*) AS total_items,
              COALESCE(SUM(quantity), 0) AS total_equipment,
              COALESCE(SUM(available_qty), 0) AS available_units
         FROM equipment`
    );
    const [borrowRow] = await q(
      `SELECT COUNT(*) AS active_borrows
         FROM borrowings
        WHERE status IN ('pending', 'approved', 'issued')`
    );
    const [damagedRow] = await q(
      `SELECT COUNT(*) AS damaged_equipment
         FROM equipment
        WHERE status IN ('damaged', 'under_maintenance')`
    );
    const [lowStockRow] = await q(
      `SELECT COUNT(*) AS low_stock_components
         FROM components
        WHERE quantity < min_quantity`
    );

    return res.json({
      total_items: Number(equipTotals?.total_items || 0),
      total_equipment: Number(equipTotals?.total_equipment || 0),
      available_units: Number(equipTotals?.available_units || 0),
      active_borrows: Number(borrowRow?.active_borrows || 0),
      damaged_equipment: Number(damagedRow?.damaged_equipment || 0),
      low_stock_components: Number(lowStockRow?.low_stock_components || 0),
    });
  } catch (err) {
    console.error('getDashboardStats error:', err.message);
    return res.status(500).json({ message: 'Failed to load dashboard stats' });
  }
}

export async function getLowStockAlerts(_req, res) {
  try {
    const components = await q(
      `SELECT c.id, c.part_code, c.name, c.type, c.quantity, c.min_quantity, c.unit, l.name AS lab_name
         FROM components c
         LEFT JOIN labs l ON l.id = c.lab_id
        WHERE c.quantity < c.min_quantity
        ORDER BY c.quantity ASC`
    );
    const damaged = await q(
      `SELECT e.id, e.asset_code, e.name, e.category, e.status, l.name AS lab_name
         FROM equipment e
         LEFT JOIN labs l ON l.id = e.lab_id
        WHERE e.status IN ('damaged', 'under_maintenance')
        ORDER BY e.id DESC`
    );
    return res.json({ components, damaged });
  } catch (err) {
    console.error('getLowStockAlerts error:', err.message);
    return res.status(500).json({ message: 'Failed to load alerts' });
  }
}

export async function getDamagedEquipment(_req, res) {
  try {
    const rows = await q(
      `SELECT e.id, e.asset_code, e.name, e.category, e.quantity, e.available_qty, e.status, l.name AS lab_name
         FROM equipment e
         LEFT JOIN labs l ON l.id = e.lab_id
        WHERE e.status IN ('damaged', 'under_maintenance', 'retired')
        ORDER BY e.id DESC`
    );
    return res.json(rows);
  } catch (err) {
    console.error('getDamagedEquipment error:', err.message);
    return res.status(500).json({ message: 'Failed to load damaged equipment list' });
  }
}

export async function getReportsSummary(_req, res) {
  try {
    const [eqCount] = await q('SELECT COUNT(*) AS count, COALESCE(SUM(quantity), 0) AS units FROM equipment');
    const [compCount] = await q('SELECT COUNT(*) AS count, COALESCE(SUM(quantity), 0) AS units FROM components');
    const [borrowCounts] = await q(
      `SELECT
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'issued' THEN 1 ELSE 0 END) AS issued,
         SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) AS returned
       FROM borrowings`
    );
    const lowStock = await q(
      `SELECT c.id, c.part_code, c.name, c.quantity, c.min_quantity, c.unit, l.name AS lab_name
         FROM components c
         LEFT JOIN labs l ON l.id = c.lab_id
        WHERE c.quantity < c.min_quantity
        ORDER BY c.quantity ASC`
    );
    const damaged = await q(
      `SELECT e.id, e.asset_code, e.name, e.status, e.quantity, l.name AS lab_name
         FROM equipment e
         LEFT JOIN labs l ON l.id = e.lab_id
        WHERE e.status IN ('damaged', 'under_maintenance')
        ORDER BY e.id DESC`
    );

    return res.json({
      totals: {
        equipment_groups: Number(eqCount?.count || 0),
        equipment_units: Number(eqCount?.units || 0),
        component_types: Number(compCount?.count || 0),
        component_units: Number(compCount?.units || 0),
        pending_borrows: Number(borrowCounts?.pending || 0),
        issued_borrows: Number(borrowCounts?.issued || 0),
        returned_borrows: Number(borrowCounts?.returned || 0),
      },
      low_stock: lowStock,
      damaged,
    });
  } catch (err) {
    console.error('getReportsSummary error:', err.message);
    return res.status(500).json({ message: 'Failed to load reports summary' });
  }
}

export async function downloadEquipmentCsv(_req, res) {
  try {
    const items = await q(
      `SELECT e.id, e.asset_code, e.name, e.category, l.name AS lab_name,
              e.quantity, e.available_qty, e.status, e.created_at
         FROM equipment e
         LEFT JOIN labs l ON l.id = e.lab_id
        ORDER BY e.id ASC`
    );

    const csv = buildCsv(
      ['ID', 'Asset Code', 'Name', 'Category', 'Laboratory', 'Total Qty', 'Available Qty', 'Status', 'Created At'],
      items.map((i) => [
        i.id,
        i.asset_code,
        i.name,
        i.category || '',
        i.lab_name || 'Unassigned',
        i.quantity,
        i.available_qty,
        i.status,
        i.created_at,
      ])
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="equipment-report.csv"');
    return res.send(csv);
  } catch (err) {
    console.error('downloadEquipmentCsv error:', err.message);
    return res.status(500).json({ message: 'Failed to export equipment CSV' });
  }
}

export async function downloadComponentsCsv(_req, res) {
  try {
    const items = await q(
      `SELECT c.id, c.part_code, c.name, c.type, l.name AS lab_name,
              c.quantity, c.min_quantity, c.unit, c.created_at
         FROM components c
         LEFT JOIN labs l ON l.id = c.lab_id
        ORDER BY c.id ASC`
    );

    const csv = buildCsv(
      ['ID', 'Part Code', 'Name', 'Type', 'Laboratory', 'Quantity', 'Min Quantity', 'Unit', 'Low Stock', 'Created At'],
      items.map((c) => [
        c.id,
        c.part_code,
        c.name,
        c.type,
        c.lab_name || 'Unassigned',
        c.quantity,
        c.min_quantity,
        c.unit,
        Number(c.quantity) < Number(c.min_quantity) ? 'YES' : 'NO',
        c.created_at,
      ])
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="components-report.csv"');
    return res.send(csv);
  } catch (err) {
    console.error('downloadComponentsCsv error:', err.message);
    return res.status(500).json({ message: 'Failed to export components CSV' });
  }
}

export async function downloadBorrowingsCsv(_req, res) {
  try {
    const rows = await q(
      `SELECT b.id, e.asset_code, e.name AS equipment_name, u.full_name AS borrower_name,
              u.email AS borrower_email, b.quantity, b.status, b.due_date, b.returned_at, b.return_condition, b.created_at
         FROM borrowings b
         JOIN equipment e ON e.id = b.equipment_id
         JOIN users u ON u.id = b.borrower_id
        ORDER BY b.id DESC`
    );

    const csv = buildCsv(
      ['ID', 'Asset Code', 'Equipment', 'Borrower', 'Email', 'Qty', 'Status', 'Due Date', 'Returned At', 'Condition', 'Requested At'],
      rows.map((r) => [
        r.id,
        r.asset_code,
        r.equipment_name,
        r.borrower_name,
        r.borrower_email,
        r.quantity,
        r.status,
        r.due_date,
        r.returned_at || '',
        r.return_condition || '',
        r.created_at,
      ])
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="borrowings-report.csv"');
    return res.send(csv);
  } catch (err) {
    console.error('downloadBorrowingsCsv error:', err.message);
    return res.status(500).json({ message: 'Failed to export borrowings CSV' });
  }
}

export async function downloadEquipmentPdf(_req, res) {
  try {
    const items = await q(
      `SELECT e.id, e.asset_code, e.name, e.category, l.name AS lab_name,
              e.quantity, e.available_qty, e.status
         FROM equipment e
         LEFT JOIN labs l ON l.id = e.lab_id
        ORDER BY e.id ASC`
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="equipment-report.pdf"');

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(res);

    doc.fillColor('#0F172A').fontSize(18).font('Helvetica-Bold').text('JU Lab Inventory - Equipment Report');
    doc.moveDown(0.3);
    doc.fillColor('#4F46E5').fontSize(10).font('Helvetica').text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown(1);

    const colX = [40, 105, 245, 360, 415, 470, 520];
    const headers = ['Code', 'Equipment Name', 'Laboratory', 'Qty', 'Avail', 'Status'];

    const drawHeader = (y) => {
      doc.rect(40, y - 4, 515, 20).fill('#4F46E5');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9);
      headers.forEach((h, i) => doc.text(h, colX[i], y + 2, { width: (colX[i + 1] || 555) - colX[i] - 4 }));
    };

    let y = doc.y;
    drawHeader(y);
    y += 22;

    doc.font('Helvetica').fontSize(9);
    items.forEach((item, idx) => {
      if (y > 760) {
        doc.addPage();
        y = 40;
        drawHeader(y);
        y += 22;
      }
      if (idx % 2 === 1) {
        doc.rect(40, y - 3, 515, 18).fill('#F8FAFC');
      }
      doc.fillColor('#0F172A');
      const cells = [
        item.asset_code || '-',
        item.name || '-',
        item.lab_name || 'Unassigned',
        String(item.quantity ?? 0),
        String(item.available_qty ?? 0),
        item.status || 'available',
      ];
      cells.forEach((val, i) => {
        doc.text(val, colX[i], y, { width: (colX[i + 1] || 555) - colX[i] - 4, ellipsis: true });
      });
      y += 18;
    });

    if (items.length === 0) {
      doc.fillColor('#0F172A').text('No equipment records found.', 40, y + 6);
    }

    doc.end();
  } catch (err) {
    console.error('downloadEquipmentPdf error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Failed to generate equipment PDF' });
    }
  }
}

export async function globalSearch(req, res) {
  const query = String(req.query?.q || '').trim();
  if (!query) {
    return res.json({ equipment: [], components: [] });
  }

  try {
    const term = `%${query}%`;
    const [equipment, components] = await Promise.all([
      q(
        `SELECT e.id, e.asset_code, e.name, e.category, e.available_qty, e.status, l.name AS lab_name
           FROM equipment e
           LEFT JOIN labs l ON l.id = e.lab_id
          WHERE e.asset_code LIKE ? OR e.name LIKE ? OR e.category LIKE ?
          ORDER BY e.id DESC
          LIMIT 6`,
        [term, term, term]
      ),
      q(
        `SELECT c.id, c.part_code, c.name, c.type, c.quantity, c.unit, l.name AS lab_name
           FROM components c
           LEFT JOIN labs l ON l.id = c.lab_id
          WHERE c.part_code LIKE ? OR c.name LIKE ? OR c.type LIKE ?
          ORDER BY c.id DESC
          LIMIT 6`,
        [term, term, term]
      ),
    ]);

    return res.json({ equipment, components });
  } catch (err) {
    console.error('globalSearch error:', err.message);
    return res.status(500).json({ message: 'Failed to search inventory' });
  }
}

export async function listActivityLogs(req, res) {
  try {
    const { action, search } = req.query || {};
    let sql = `
      SELECT a.id, a.user_id, a.action, a.entity_type, a.entity_id, a.details, a.created_at,
             u.full_name AS user_name, u.email AS user_email, r.name AS role
        FROM activity_logs a
        LEFT JOIN users u ON u.id = a.user_id
        LEFT JOIN roles r ON r.id = u.role_id
       WHERE 1 = 1
    `;
    const params = [];

    if (action && String(action).trim()) {
      sql += ` AND a.action = ?`;
      params.push(String(action).trim());
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      sql += ` AND (a.action LIKE ? OR a.entity_type LIKE ? OR a.details LIKE ? OR u.full_name LIKE ?)`;
      params.push(term, term, term, term);
    }

    sql += ` ORDER BY a.id DESC LIMIT 200`;

    const rows = await q(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error('listActivityLogs error:', err.message);
    return res.status(500).json({ message: 'Failed to load activity logs' });
  }
}
