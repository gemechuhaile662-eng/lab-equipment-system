const express = require('express');
const auth = require('../middleware/auth');

module.exports = (sequelize) => {
  const Component = require('../models/Component')(sequelize);
  const StockTransaction = require('../models/StockTransaction')(sequelize);
  const User = require('../models/User')(sequelize);
  const router = express.Router();

  // GET recent stock movements
  router.get('/history', auth, async (req, res) => {
    try {
      const history = await StockTransaction.findAll({
        include: [
          { model: Component, attributes: ['comp_name'] },
          { model: User, attributes: ['full_name'] }
        ],
        order: [['createdAt', 'DESC']],
        limit: 20
      });
      res.json(history);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // POST Stock In or Out
  router.post('/adjust', auth, async (req, res) => {
    const { component_id, type, quantity, notes } = req.body;
    try {
      const comp = await Component.findByPk(component_id);
      if (!comp) return res.status(404).json({ error: 'Component not found' });

      if (type === 'IN') {
        comp.quantity += quantity;
      } else if (type === 'OUT') {
        if (comp.quantity < quantity) return res.status(400).json({ error: 'Not enough stock' });
        comp.quantity -= quantity;
      }
      await comp.save();

      await StockTransaction.create({
        component_id, user_id: req.user.user_id, txn_type: type, quantity, notes
      });

      res.json({ message: 'Stock updated', new_quantity: comp.quantity });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  return router;
};