const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('PasswordResetToken', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    token: { type: DataTypes.STRING, allowNull: false },
    expires_at: { type: DataTypes.DATE, allowNull: false }
  }, { timestamps: false, tableName: 'password_reset_tokens' });
};