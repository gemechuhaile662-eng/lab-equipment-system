const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Component = sequelize.define('Component', {
    comp_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    comp_name: { type: DataTypes.STRING(100), allowNull: false },
    category: { type: DataTypes.STRING(50) },
    unit: { type: DataTypes.STRING(20), defaultValue: 'pcs' },
    quantity: { type: DataTypes.INTEGER, defaultValue: 0 },
    min_threshold: { type: DataTypes.INTEGER, defaultValue: 0 },
    unit_price: { type: DataTypes.DECIMAL(10, 2) },
    supplier_id: { type: DataTypes.INTEGER },
    lab_id: { type: DataTypes.INTEGER },
    qr_code: { type: DataTypes.STRING(50), unique: true }
  }, {
    timestamps: true,
    tableName: 'components'
  });

  return Component;
};