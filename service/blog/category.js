const { Op } = require("sequelize");

const { Category } = require("@models/blog/category");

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
  static async update({ id, name, status, sort_order, p_id = null }) {
    return await Category.update(
      { name, status, sort_order, p_id },
      { where: { id } }
    );
  }

  // 分类列表
  static async list({ status, name, id }) {
    const allWhere = {};
    if (status) {
      allWhere.status = status;
    }
    if (name) {
      allWhere.name = { [Op.like]: `%${name}%` };
    }
    if (id) {
      allWhere.id = id;
    }

    return await Category.findAll({
      where: allWhere,
      order: [["created_at", "DESC"]],
    });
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

  // 删除分类：检查存在 + 删除
  static async destroy(req) {
    const id = req.v.get("path.id") || req.v.get("body.id");
    if (!(await CategoryDao.isExist(id, "id"))) {
      throw new global.errs.NotFound("没有找到相关分类");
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
      status: body.status,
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