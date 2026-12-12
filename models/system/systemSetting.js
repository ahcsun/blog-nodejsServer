const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 框架级系统设置（与博客站点设置 blog_settings 分开）
class SystemSetting extends Model {}

SystemSetting.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    key: { type: DataTypes.STRING(100), allowNull: false, unique: true, comment: "配置键" },
    value: { type: DataTypes.TEXT, allowNull: true, comment: "配置值（JSON字符串）" },
    group: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "basic",
      comment: "配置分组：basic/security/notification",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "SystemSetting",
    tableName: "system_settings",
    indexes: [{ unique: true, fields: ["key"] }, { fields: ["group"] }],
  }
);

sqManager.initTable(SystemSetting);

module.exports = { SystemSetting };
