const express = require('express');
const auth = require('../middleware/auth');

module.exports = (sequelize) => {
  const Borrowing = require('../models/Borrowing')(sequelize);
  const Equipment = require('../models/Equipment')(sequelize);
  const Component = require('../models/Component')(sequelize);
  const router = express.Router();

  // GET my active borrowings
  router.get('/my', auth, async (req, res) => {
    try {
      const list = await Borrowing.findAll({
        where: { borrower_id: req.user.user_id, status: 'borrowed' },
        include: [Equipment, Component]
      });
      res.json(list);
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  // RETURN an item
  router.post('/:id/return', auth, async (req, res) => {
    try {
      const borrow = await Borrowing.findByPk(req.params.id);
      if (!borrow) return res.status(404).json({ error: 'Not found' });
      
      borrow.status = 'returned';
      borrow.return_date = new Date();
      await borrow.save();

      if (borrow.equip_id) {
        await Equipment.update({ status: 'available' }, { where: { equip_id: borrow.equip_id } });
      } else if (borrow.comp_id) {
        const comp = await Component.findByPk(borrow.comp_id);
        if (comp) { comp.quantity += borrow.quantity; await comp.save(); }
      }

      res.json({ message: 'Returned successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  return router;
};