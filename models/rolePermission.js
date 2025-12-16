const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 定义角色权限模型
class RolePermission extends Model {};

// 初始角色权限模型
RolePermission.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "关联唯一标识",
    },
    role_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      // 外键约束在关联部分定义
    },
    permission_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      // 外键约束在关联部分定义
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "RolePermission",
    tableName: "role_permissions",
    indexes: [
      {
        unique: true,
        fields: ["role_id", "permission_id"], // 防止重复分配同一权限给同一角色
      },
    ],
  }
);

sqManager.initTable(RolePermission);

module.exports = {
  RolePermission,
};
