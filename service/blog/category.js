const { Op } = require("sequelize");

const { Category } = require("@models/blog/category");

class CategoryDao {
  /** 分类是否存在 */
  async isExist(filed, type) {
    const isNeId = ["id", "name"].every((key) => type.split(",").includes(key));
    const res = await Category.count({
      where: isNeId ? { [Op.and] : { name: filed.name, id: { [Op.ne]: filed.id } } } : { [type] : filed },
    });
    return res > 0;
  }

  // 创建分类
  static async create({ name, sort_order = 1, parent_id = 0 }) {
    await Category.create({ name, sort_order, parent_id });
  }

  // 删除分类
  static async destroy(id) {
    await Category.destroy({ where: { id } });
  }

  // 更新分类
  static async update({ id, name, status, sort_order, parent_id = 0 }) {
    await Category.update(
      {
        name,
        status,
        sort_order,
        parent_id,
      },
      {
        where: { id },
      },
    );
  }

  // 分类列表
  static async list({ status, name, id }) {
    const allWhere = {};
    if (status) {
      allWhere.status = status;
    }

    if (name) {
      allWhere.name = {
        [Op.like]: `%${name}%`,
      };
    }

    if (id) {
      allWhere.id = id;
    }

    return await Category.findAll({
      where: allWhere,
      order: [["created_at", "DESC"]],
    });
  }
}

module.exports = {
  CategoryDao,
};
