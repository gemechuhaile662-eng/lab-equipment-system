const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Borrowing = sequelize.define('Borrowing', {
    borrow_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    equip_id: { type: DataTypes.INTEGER, allowNull: true },
    comp_id: { type: DataTypes.INTEGER, allowNull: true },
    borrower_id: { type: DataTypes.INTEGER, allowNull: false },
    issued_by: { type: DataTypes.INTEGER, allowNull: false },
    borrow_date: { type: DataTypes.DATEONLY, allowNull: false },
    due_date: { type: DataTypes.DATEONLY, allowNull: false },
    return_date: { type: DataTypes.DATEONLY },
    quantity: { type: DataTypes.INTEGER, defaultValue: 1 },
    status: { 
      type: DataTypes.ENUM('pending', 'borrowed', 'returned', 'returned_late', 'overdue', 'lost', 'rejected'), 
      defaultValue: 'pending' 
    },
    condition_on_return: { type: DataTypes.STRING(50) }
  }, {
    timestamps: true,
    tableName: 'borrowings'
  });

  return Borrowing;
};
