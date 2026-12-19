const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

class Menu extends Model {}

Menu.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "菜单唯一标识",
    },
    p_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      comment: "父菜单ID，为空表示顶级",
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: "菜单名称",
    },
    url: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "菜单路径（可为外链）",
    },
    type: {
      type: DataTypes.TINYINT,
      defaultValue: 0,
      comment: "菜单类型：0-菜单，1-按钮",
    },
    icon: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: "菜单图标",
    },
    permissions: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: "所需权限码，为空表示无需权限",
    },
    sort: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: "排序",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Menu",
    tableName: "menus",
    indexes: [
      {
        name: "idx_menu_p_id",
        fields: ["p_id"],
        comment: "加速按父菜单ID查询子菜单",
      },
    ],
  }
);

sqManager.initTable(Menu);

module.exports = {
  Menu,
};