const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 定义分类模型
class Category extends Model {}

// 初始分类模型
Category.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: "分类id",
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: "分类名称",
    },
    sort_order: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 1,
      comment: "排序编号,默认1,数值越大排越前,相等则自然排序",
    },
    p_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      comment: '父分类ID，用于实现多级分类结构，为空表示顶级分类'
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Category",
    tableName: "blog_categories",
    indexes: [
      {
        name: "idx_p_id",
        fields: ["p_id"],
        comment: "加速按父分类ID查询子分类",
      },
    ],
    comment: "文章分类表，支持多级分类结构",
  }
);

sqManager.initTable(Category);

module.exports = {
  Category,
};
