const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const StockTransaction = sequelize.define('StockTransaction', {
    txn_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    component_id: { type: DataTypes.INTEGER, allowNull: false },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    txn_type: { type: DataTypes.ENUM('IN', 'OUT'), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    notes: { type: DataTypes.STRING(255) }
  }, { timestamps: true, tableName: 'stock_transactions' });

  return StockTransaction;
};