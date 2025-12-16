const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 定义权限模型
class Permission extends Model {}

// 初始权限模型
Permission.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "权限唯一标识",
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: "权限名称",
    },
    code: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      comment: "权限代码，用于程序识别，格式: 资源:操作（user.create）",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "权限描述",
    },
    module: {
      type: DataTypes.STRING(50),
      comment: "权限所属模块，如:user, article, system",
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "是否为默认角色，新用户自动分配",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Permission",
    tableName: "permissions",
    indexes: [
      {
        unique: true,
        fields: ["code"], // 权限名唯一索引
      },
      {
        fields: ["module"], // 模块索引
      },
    ],
  }
);

sqManager.initTable(Permission);

module.exports = {
  Permission,
};
