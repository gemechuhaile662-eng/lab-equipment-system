const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Equipment = sequelize.define('Equipment', {
    equip_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    asset_tag: { type: DataTypes.STRING(20), unique: true, allowNull: false },
    equip_name: { type: DataTypes.STRING(100), allowNull: false },
    category: { type: DataTypes.STRING(50) },
    lab_id: { type: DataTypes.INTEGER },
    supplier_id: { type: DataTypes.INTEGER },
    serial_no: { type: DataTypes.STRING(50) },
    purchase_date: { type: DataTypes.DATEONLY },
    unit_price: { type: DataTypes.DECIMAL(12, 2) },
    status: { 
      type: DataTypes.ENUM('available', 'borrowed', 'damaged', 'under_maintenance', 'retired'), 
      defaultValue: 'available' 
    },
    qr_code: { type: DataTypes.STRING(50), unique: true }
  }, {
    timestamps: true,
    tableName: 'equipment'
  });

  return Equipment;
};