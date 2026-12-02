const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 定义角色模型
class Role extends Model {}

// 初始角色模型
Role.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "角色唯一标识",
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: "角色名称",
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: "角色代码，用于程序识别",
    },
    description: {
      type: DataTypes.TEXT,
      comment: "角色描述",
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "是否为默认角色，新用户自动分配",
    },
    isCategory: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: "是否为分类节点，分类不可分配权限、不可编辑删除",
    },
    p_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      comment: "父角色ID，用于实现多级分类结构，为空表示顶级分类",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Role",
    tableName: "roles",
    indexes: [
      {
        unique: true,
        fields: ["code"],
      },
      {
        name: "idx_p_id",
        fields: ["p_id"],
        comment: "加速按父角色ID查询子分类",
      },
    ],
  }
);

sqManager.initTable(Role);

module.exports = {
  Role,
};