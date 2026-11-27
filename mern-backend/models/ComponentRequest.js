const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ComponentRequest = sequelize.define('ComponentRequest', {
    request_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    component_id: { type: DataTypes.INTEGER, allowNull: false },
    technician_id: { type: DataTypes.INTEGER, allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    reason: { type: DataTypes.STRING(255) },
    status: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' }
  }, { timestamps: true, tableName: 'component_requests' });

  return ComponentRequest;
};