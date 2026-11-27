const express = require('express');
const auth = require('../middleware/auth');

module.exports = (sequelize) => {
  const User = require('../models/User')(sequelize);
  const router = express.Router();

  // GET all users
  router.get('/', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Admin only' });
    const users = await User.findAll({ attributes: { exclude: ['password'] } });
    res.json(users);
  });

  // UPDATE user role
  router.put('/:id/role', auth, async (req, res) => {
    if (req.user.role !== 'Admin') return res.status(403).json({ error: 'Admin only' });
    try {
      const user = await User.findByPk(req.params.id);
      if (!user) return res.status(404).json({ error: 'User not found' });
      user.role = req.body.role;
      await user.save();
      res.json({ message: 'Role updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
  });

  return router;
};