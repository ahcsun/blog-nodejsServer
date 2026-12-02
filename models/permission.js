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
      allowNull: true,
      unique: true,
      comment: "权限代码，用于程序识别，格式: 资源:操作（user:create）。分类节点为 null",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "权限描述",
    },
    module: {
      type: DataTypes.STRING(50),
      comment: "权限所属模块，如:user, article, system",
    },
    isCategory: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "是否为分类节点（分组用，不参与权限判定）",
    },
    p_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      comment: "父权限ID，用于实现多级分类结构，为空表示顶级",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Permission",
    tableName: "permissions",
    indexes: [
      {
        unique: true,
        fields: ["code"],
      },
      {
        fields: ["module"],
      },
      {
        name: "idx_permission_p_id",
        fields: ["p_id"],
        comment: "加速按父权限ID查询子权限",
      },
    ],
  }
);

sqManager.initTable(Permission);

module.exports = {
  Permission,
};
