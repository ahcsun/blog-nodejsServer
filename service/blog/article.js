const { Op } = require("sequelize");

const { Article } = require("@models/blog/article");
const { Category } = require("@models/blog/category");
const { Comment } = require("@models/blog/comment");
const { User } = require("@models/user");
const { transferByTocList } = require("@lib/utils");

// 定义文章模型
class ArticleDao {
  /** 文章是否存在 */
  async isExist(filed, type) {
    const isNeId = ["id", "title"].every((key) => type.split(",").includes(key));
    const res = await Article.count({
      where: isNeId ? { [Op.and] : { title: filed.title, id: { [Op.ne]: filed.id } } } : { [type] : filed },
    });
    return res > 0;
  }

  static async _handleCategory(data, ids) {
    const finner = {
      where: {
        id: {},
      },
      attributes: ["id", "name"],
    };

    if (Array.isArray(ids)) {
      finner.where.id = {
        [Op.in]: ids,
      };
    } else {
      finner.where.id = ids;
    }

    try {
      if (Array.isArray(ids)) {
        const res = await Category.findAll(finner);
        let category = {};
        res.forEach((item) => {
          category[item.id] = item;
        });
        data.forEach((item) => {
          item.setDataValue( "category_info", category[item.category_id] || null);
        });
      } else {
        const res = await Category.findOne(finner);
        data.setDataValue("category_info", res);
      }

      return [null, data];
    } catch (err) {
      return [err, null];
    }
  }

  static async _handleUser(data, ids) {
    const finner = {
      where: {
        id: {},
      },
      attributes: ["id", "email", "nickname"],
    };

    if (Array.isArray(ids)) {
      finner.where.id = {
        [Op.in]: ids,
      };
    } else {
      finner.where.id = ids;
    }

    if (Array.isArray(ids)) {
      const res = await User.findAll(finner);
      let user = {};
      res.forEach((item) => {
        user[item.id] = item;
      });

      data.forEach((item) => {
        item.setDataValue("user_info", user[item.user_id] || null);
      });
    } else {
      const res = await User.findOne(finner);
      data.setDataValue("user_info", res);
    }
  }

  // 创建文章
  static async create(v, user_id) {
    const {
      title,
      description,
      img_url,
      seo_keyword,
      status = 1,
      sort_order,
      category_id,
      content,
    } = v.data.body;
    // 创建文章
    return await Article.create({
        user_id,
        title,
        description,
        img_url,
        seo_keyword,
        status,
        sort_order,
        category_id,
        content,
        toc: JSON.stringify(transferByTocList(v.get("body.tocList"))),
      });
  }

  // 获取文章列表
  static async list(params = {}) {
    const { page = 1, limit = 10, status, keyword, category_id } = params;

    //文章过滤条件
    let articleFilter = {};

    // 分类过滤条件
    let categoryFilter = {};

    // 筛选方式：存在分类ID
    if (category_id) {
      categoryFilter.id = category_id;
    }

    // 筛选方式：存在搜索文章标题关键字
    if (keyword) {
      articleFilter.title = {
        [Op.like]: `%${keyword}%`,
      };
    }
    //筛选方式：存在文章状态
    if (status) {
      articleFilter.status = status;
    }
    
    //排序过滤 默认为创建时间排序
    let orderField = "created_at";

    switch (status) {
      //发布状态
      case 'published':
        orderField = 'published_at';
      break;
      //草稿状态
      case 'draft':
        orderField = 'updated_at';
      break;
      //待审核状态
      case 'pending':
        orderField = 'created_at';
      break;
    }

    const article = await Article.scope({ method: ['deleted', [0, 2] ] }).findAndCountAll({
      // include: [
      //   {
      //     model: Category,
      //     as: "category_info",
      //     attributes: ["id", "name"],
      //     where: categoryFilter,
      //   },
      // ],
      offset: (page * 1 - 1) * limit, //跳过多少条数据查询
      limit: +limit, //每页10条
      where: articleFilter,
      order: [['created_at', "DESC"]],
      attributes: {
        exclude: ["content", "toc"],
      },
    });

    // 处理创建人
    // await ArticleDao._handleUser(article.rows,arrayUnique(article.rows.map((item) => item.user_id)));

    const total_pages = Math.ceil(article.count / limit);

    return {
        rows : article.rows,
        // 分页
        meta: {
          page,
          limit,
          total: article.count,
          total_pages,
          hasNext_page: page < total_pages,
        },
    };
  }

  // 删除文章
  static async destroy(id) {
    await Article.destroy({ where: { id } });
  }

  // 更新文章
  static async update(v, user_id) {
    const {
      id,
      title,
      description,
      img_url,
      seo_keyword,
      status = 1,
      sort_order,
      category_id,
      content,
    } = v.data.body;
    // 更新文章
    await Article.update({
        user_id,
        title,
        description,
        img_url,
        seo_keyword,
        status,
        sort_order,
        category_id,
        content,
        toc: JSON.stringify(transferByTocList(v.get("body.tocList"))),
    },{
      where: { id }
    });
  }

  // 文章详情
  static async detail(id) {
    let article = await Article.findOne({
      where: {
        id,
        deleted_at: null,
      },
    });

    // 处理分类
    const [categoryError, dataAndCategory] = await ArticleDao._handleCategory(
      article,
      article.category_id
    );
    if (!categoryError) {
      article = dataAndCategory;
    }

    // 处理创建人
    await ArticleDao._handleUser(article, article.user_id);

    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }

    const comment = await Comment.findAndCountAll({
      where: {
        article_id: id,
        status: 1,
        deleted_at: null,
      },
      attributes: ["id"],
    });

    if (comment) {
      article.setDataValue("comment_count", comment.count || 0);
    }
    return article;
  }

  // 更新文章浏览次数
  static async updateBrowse(id, browse) {
    // 查询文章
    const article = await Article.findByPk(id);
    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    // 更新文章浏览
    article.browse = browse;

    try {
      const res = await article.save();
      return [null, res];
    } catch (err) {
      return [err, null];
    }
  }
}

module.exports = {
  ArticleDao,
};
