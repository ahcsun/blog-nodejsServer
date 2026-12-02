const { Op } = require("sequelize");

const { Article } = require("@models/blog/article");
const { Category } = require("@models/blog/category");
const { Comment } = require("@models/blog/comment");
const { User } = require("@models/user");
const { transferByTocList } = require("@lib/utils");

/**
 * 数据访问层：文章 CRUD
 */
class ArticleDao {
  /** 文章是否存在 */
  static async isExist(filed, type) {
    const isNeId = ["id", "title"].every((key) => type.split(",").includes(key));
    const res = await Article.count({
      where: isNeId
        ? { [Op.and]: { title: filed.title, id: { [Op.ne]: filed.id } } }
        : { [type]: filed },
    });
    return res > 0;
  }

  static async create(data) {
    return await Article.create(data);
  }

  static async destroy(id) {
    return await Article.destroy({ where: { id } });
  }

  static async update(id, data) {
    return await Article.update(data, { where: { id } });
  }

  static async findById(id) {
    return await Article.findByPk(id);
  }

  // 文章列表
  static async list(params = {}) {
    const { page = 1, limit = 10, status, keyword, category_id } = params;

    const articleFilter = {};
    if (category_id) {
      articleFilter.category_id = category_id;
    }
    if (keyword) {
      articleFilter.title = { [Op.like]: `%${keyword}%` };
    }
    if (status) {
      articleFilter.status = status;
    }

    const article = await Article.findAndCountAll({
      offset: (page - 1) * limit,
      limit: +limit,
      where: articleFilter,
      order: [["created_at", "DESC"]],
      attributes: { exclude: ["content", "toc"] },
    });

    const total_pages = Math.ceil(article.count / limit);
    return {
      list: article.rows,
      meta: {
        page,
        limit,
        total: article.count,
        total_pages,
        hasNext_page: page < total_pages,
      },
    };
  }

  // 文章详情：关联分类、用户、评论数
  static async detail(id) {
    let article = await Article.findOne({ where: { id } });
    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }

    // 关联分类
    if (article.category_id) {
      const category = await Category.findByPk(article.category_id, {
        attributes: ["id", "name"],
      });
      article.setDataValue("category_info", category || null);
    } else {
      article.setDataValue("category_info", null);
    }

    // 关联用户
    if (article.user_id) {
      const user = await User.findByPk(article.user_id, {
        attributes: ["id", "username", "email"],
      });
      article.setDataValue("user_info", user || null);
    } else {
      article.setDataValue("user_info", null);
    }

    // 评论数
    const commentCount = await Comment.count({
      where: { article_id: id, status: "approved" },
    });
    article.setDataValue("comment_count", commentCount);

    return article;
  }

  // 更新浏览次数
  static async updateBrowse(id, browse) {
    const article = await Article.findByPk(id);
    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    article.browse_num = browse;
    return await article.save();
  }
}

/**
 * 业务层：文章业务校验 + 编排
 */
class ArticleService {
  // 创建文章
  static async create(req) {
    const body = req.v.get("body");

    // 分类必须存在
    const category = await Category.findByPk(body.category_id);
    if (!category) {
      throw new global.errs.NotFound("分类不存在");
    }
    // 标题查重
    if (await ArticleDao.isExist(body.title, "title")) {
      throw new global.errs.Existing("文章标题已存在");
    }

    const data = {
      user_id: req.auth.uid,
      title: body.title,
      description: body.description,
      img_url: body.img_url || null,
      seo_keyword: body.seo_keyword,
      status: body.status || "draft",
      comment_switch: body.comment_switch !== undefined ? body.comment_switch : 1,
      sort_order: body.sort_order || 1,
      category_id: body.category_id,
      content: body.content,
      toc: JSON.stringify(transferByTocList(body.tocList || [])),
    };
    return await ArticleDao.create(data);
  }

  // 删除文章
  static async destroy(req) {
    const id = req.v.get("path.id");
    if (!(await ArticleDao.findById(id))) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    await ArticleDao.destroy(id);
    return { id };
  }

  // 更新文章
  static async update(req) {
    const body = req.v.get("body");
    const id = body.id;

    if (!(await ArticleDao.findById(id))) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    if (body.category_id) {
      const category = await Category.findByPk(body.category_id);
      if (!category) {
        throw new global.errs.NotFound("分类不存在");
      }
    }
    if (await ArticleDao.isExist({ id, title: body.title }, "id,title")) {
      throw new global.errs.Existing("文章标题已存在");
    }

    const data = { user_id: req.auth.uid };
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.img_url !== undefined) data.img_url = body.img_url;
    if (body.seo_keyword !== undefined) data.seo_keyword = body.seo_keyword;
    if (body.status !== undefined) data.status = body.status;
    if (body.comment_switch !== undefined) data.comment_switch = body.comment_switch;
    if (body.sort_order !== undefined) data.sort_order = body.sort_order;
    if (body.category_id !== undefined) data.category_id = body.category_id;
    if (body.content !== undefined) data.content = body.content;
    if (body.tocList !== undefined) data.toc = JSON.stringify(transferByTocList(body.tocList || []));

    await ArticleDao.update(id, data);
    return await ArticleDao.findById(id);
  }

  // 文章列表
  static async list(req) {
    const query = req.v.get("query");
    return await ArticleDao.list(query);
  }

  // 文章详情 + 浏览数 +1
  static async detail(req) {
    const id = req.v.get("query.id") || req.v.get("path.id");
    const article = await ArticleDao.detail(id);
    await ArticleDao.updateBrowse(id, (article.browse_num || 0) + 1);
    return article;
  }
}

module.exports = {
  ArticleDao,
  ArticleService,
};