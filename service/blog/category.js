const { Op } = require("sequelize");

const { Category } = require("@models/blog/category");
const { Article } = require("@models/blog/article");

class CategoryDao {
  /** 分类是否存在 */
  static async isExist(filed, type) {
    const isNeId = ["id", "name"].every((key) => type.split(",").includes(key));
    const res = await Category.count({
      where: isNeId
        ? { [Op.and]: { name: filed.name, id: { [Op.ne]: filed.id } } }
        : { [type]: filed },
    });
    return res > 0;
  }

  // 创建分类
  static async create({ name, sort_order = 1, p_id = null }) {
    return await Category.create({ name, sort_order, p_id });
  }

  // 删除分类
  static async destroy(id) {
    return await Category.destroy({ where: { id } });
  }

  // 更新分类
  static async update({ id, name, sort_order, p_id = null }) {
    return await Category.update(
      { name, sort_order, p_id },
      { where: { id } }
    );
  }

  // 分类列表（带文章数）
  static async list({ name, id } = {}) {
    const allWhere = {};
    if (name) {
      allWhere.name = { [Op.like]: `%${name}%` };
    }
    if (id) {
      allWhere.id = id;
    }

    const categories = await Category.findAll({
      where: allWhere,
      order: [["sort_order", "ASC"], ["id", "ASC"]],
    });

    if (!categories.length) return [];

    const counts = await Article.findAll({
      attributes: ["category_id", [Article.sequelize.fn("COUNT", Article.sequelize.col("id")), "count"]],
      group: ["category_id"],
      raw: true,
    });
    const countMap = {};
    counts.forEach((c) => { countMap[c.category_id] = +c.count; });

    return categories.map((c) => ({
      ...c.toJSON(),
      articleCount: countMap[c.id] || 0,
    }));
  }

  static async findById(id) {
    return await Category.findByPk(id);
  }
}

class CategoryService {
  // 创建分类：查重 + 创建
  static async create(req) {
    const body = req.v.get("body");
    if (await CategoryDao.isExist(body.name, "name")) {
      throw new global.errs.Existing("分类已存在");
    }
    return await CategoryDao.create({
      name: body.name,
      sort_order: body.sort_order,
      p_id: body.p_id || null,
    });
  }

  // 删除分类：检查存在 + 检查是否有文章 + 删除
  static async destroy(req) {
    const id = req.v.get("body.id");
    if (!(await CategoryDao.isExist(id, "id"))) {
      throw new global.errs.NotFound("没有找到相关分类");
    }
    const articleCount = await Article.count({ where: { category_id: id } });
    if (articleCount > 0) {
      throw new global.errs.Forbidden(`该分类下有 ${articleCount} 篇文章，无法删除`);
    }
    await CategoryDao.destroy(id);
    return { id };
  }

  // 更新分类：检查存在 + 同名排除自己 + 更新
  static async update(req) {
    const body = req.v.get("body");
    if (!(await CategoryDao.isExist(body.id, "id"))) {
      throw new global.errs.NotFound("没有找到相关分类");
    }
    if (await CategoryDao.isExist({ id: body.id, name: body.name }, "id,name")) {
      throw new global.errs.Existing("当前修改的分类已存在");
    }
    await CategoryDao.update({
      id: body.id,
      name: body.name,
      sort_order: body.sort_order,
      p_id: body.p_id || null,
    });
    return await CategoryDao.findById(body.id);
  }

  // 分类列表
  static async list(req) {
    const query = req.v.get("query");
    return await CategoryDao.list(query);
  }
}

module.exports = {
  CategoryDao,
  CategoryService,
};