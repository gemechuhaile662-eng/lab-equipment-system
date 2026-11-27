const express = require('express');

module.exports = (sequelize) => {
  const Equipment = require('../models/Equipment')(sequelize);
  const Component = require('../models/Component')(sequelize);
  const router = express.Router();

  // GET /api/items (List all)
  router.get('/', async (req, res) => {
    try {
      const equipment = await Equipment.findAll();
      const components = await Component.findAll();

        const items = [
        ...equipment.map(e => ({
          id: e.equip_id,
          item_type: 'equipment',
          name: e.equip_name,
          category: e.category,
          asset_tag: e.asset_tag,
          qr_code: e.qr_code,
          status: e.status
        })),
        ...components.map(c => ({
          id: c.comp_id,
          item_type: 'component',
          name: c.comp_name,
          category: c.category,
          asset_tag: null,
          qr_code: c.qr_code,
          quantity: c.quantity,
          min_threshold: c.min_threshold
        }))
      ];
      res.json(items);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/items/:type/:id (Single Item)
  router.get('/:type/:id', async (req, res) => {
    try {
      const { type, id } = req.params;
      
      if (type === 'equipment') {
        const item = await Equipment.findByPk(id);
        if (!item) return res.status(404).json({ error: 'Not found' });
        
        return res.json({
          item_type: 'equipment',
          item_id: item.equip_id,
          display_name: item.equip_name,
          unit_price: item.unit_price,
          status: item.status,
          asset_tag: item.asset_tag,
          serial_no: item.serial_no,
          qr_code: item.qr_code,
          quantity: null,
          low_stock: false
        });
      } 
      
      if (type === 'component') {
        const item = await Component.findByPk(id);
        if (!item) return res.status(404).json({ error: 'Not found' });
        
        return res.json({
          item_type: 'component',
          item_id: item.comp_id,
          display_name: item.comp_name,
          unit_price: item.unit_price,
          quantity: item.quantity,
          unit: item.unit,
          low_stock: item.quantity <= item.min_threshold,
          qr_code: item.qr_code
        });
      }
      
      res.status(400).json({ error: 'Invalid item type' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};