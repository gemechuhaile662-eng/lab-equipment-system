const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

module.exports = (sequelize) => {
  const User = require('../models/User')(sequelize);
  const router = express.Router();

  // REGISTER
  router.post('/register', async (req, res) => {
    try {
      const { full_name, email, password, phone } = req.body;

      let user = await User.findOne({ where: { email } });
      if (user) return res.status(400).json({ error: 'Email already registered' });

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      user = await User.create({
        full_name,
        email,
        password: hashedPassword,
        phone,
        role: 'Viewer'
      });

      const token = jwt.sign({ id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

      res.status(201).json({ message: 'Registered', token, user: { full_name, email, role: user.role } });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // LOGIN
  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

      const token = jwt.sign({ id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

      res.json({ message: 'Logged in', token, user: { full_name: user.full_name, email: user.email, role: user.role } });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};