const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

class Setting extends Model {}

Setting.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, comment: "配置id" },
    key: { type: DataTypes.STRING(100), allowNull: false, unique: true, comment: "配置键" },
    value: { type: DataTypes.TEXT, allowNull: true, comment: "配置值（JSON字符串）" },
    group: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "site_basic",
      comment: "配置分组：site_basic/site_about/site_footer",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Setting",
    tableName: "blog_settings",
    indexes: [{ unique: true, fields: ["key"] }, { fields: ["group"] }],
  }
);

sqManager.initTable(Setting);

module.exports = { Setting };