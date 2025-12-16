const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 定义用户角色模型
class UserRole extends Model {};

// 初始用户角色模型
UserRole.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "关联唯一标识",
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      // 外键约束在关联部分定义
    },
    role_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      // 外键约束在关联部分定义
    }
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "UserRole",
    tableName: "user_roles",
    indexes: [
      {
        unique: true,
        fields: ["user_id", "role_id"], // 防止重复分配同一角色给同一用户
      },
    ],
  }
);

sqManager.initTable(UserRole);

module.exports = {
  UserRole,
};
