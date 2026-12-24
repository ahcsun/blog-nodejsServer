const { Op } = require("sequelize");

const { Article } = require("@models/blog/article");
const { ArticleFavorite } = require("@models/blog/articleFavorite");
const { Category } = require("@models/blog/category");
const { Comment } = require("@models/blog/comment");
const { User } = require("@models/user");
const { transferByTocList } = require("@lib/utils");

// 全视角角色：博客内容管理角色，能查看所有作者的文章（列表、详情）。
const FULL_VIEW_ROLES = ["super_admin", "content_manager", "content_reviewer"];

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

  // 用实例 update 而不是 Article.update 静态方法：
  // 静态批量更新不会触发 beforeUpdate 钩子，published_at 就不会自动写入
  static async update(id, data) {
    const article = await Article.findByPk(id);
    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    return await article.update(data);
  }

  static async findById(id) {
    return await Article.findByPk(id);
  }

  /**
   * 取「某个分类 + 它下面所有后代分类」的 id。
   *
   * 为什么不用 SQL 递归：分类表数据量很小，一次全查出来在内存里建树更简单，
   * 也不用依赖 MySQL 8 的递归 CTE。
   *
   * 例子：前端开发(1) -> Vue(4) -> Vue3(9)，传 1，返回 [1, 4, 9]
   *
   * 步骤：
   * 1. 一次查出所有分类的 id 和 p_id；
   * 2. 用 Map 建「父 id -> 子 id 数组」的索引，key 用 0 表示顶级分类；
   * 3. 从传入的分类开始做深度优先遍历（栈），把自身和所有后代都收集起来；
   * 4. seen 用来防止脏数据造成父子环时死循环。
   */
  static async categoryTreeIds(categoryId) {
    // 1. 全部分类的 id + 父 id
    const all = await Category.findAll({
      attributes: ["id", "p_id"],
      raw: true,
    });

    // 2. 建索引：childrenMap.get(父id) = [子id, 子id...]
    const childrenMap = new Map();
    all.forEach((c) => {
      const parentId = c.p_id ?? 0; // 顶级分类的 p_id 是 null，统一当成 0
      if (!childrenMap.has(parentId)) childrenMap.set(parentId, []);
      childrenMap.get(parentId).push(c.id);
    });

    // 3. 深度优先：栈里放“待处理的分类 id”
    const ids = [];
    const seen = new Set();
    const stack = [Number(categoryId)];

    while (stack.length) {
      const id = stack.pop();

      // 4. 处理过就跳过，防止父子关系异常时无限循环
      if (seen.has(id)) continue;
      seen.add(id);
      ids.push(id);

      // 把当前分类的所有直接子分类压栈，后续继续往下找
      const children = childrenMap.get(id) || [];
      stack.push(...children);
    }

    return ids;
  }

  // 文章列表（带分类、作者，支持分类树、年月过滤）
  static async list(params = {}, { publicOnly = false } = {}) {
    const {
      page = 1,
      limit = 10,
      status,
      keyword,
      category_id,
      year,
      month,
      sort = "latest", // latest：按创建时间；recommend：按推荐权重
      user_id, // 数据范围过滤：非全视角角色 adminList 会传，只查自己的文章
    } = params;

    const articleFilter = {};
    // 数据范围过滤：传入 user_id 时只查该作者的文章
    if (user_id) articleFilter.user_id = user_id;

    // 分类过滤：传任意层级分类 id，都查出「该分类 + 所有后代分类」下的文章
    if (category_id) {
      const categoryIds = await ArticleDao.categoryTreeIds(category_id);
      articleFilter.category_id = { [Op.in]: categoryIds };
    }

    if (keyword) articleFilter.title = { [Op.like]: `%${keyword}%` };
    // 公开列表永远只返回已发布；后台列表由 adminList 显式放开
    if (publicOnly) articleFilter.status = "published";
    else if (status) articleFilter.status = status;
    if (year && month) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 1);
      articleFilter.created_at = { [Op.gte]: start, [Op.lt]: end };
    }

    // 排序映射
    // latest：创建时间降序（不是 id，id 只能代表插入顺序）
    // recommend：推荐权重优先，权重相同再按创建时间
    const orderMap = {
      latest: [["created_at", "DESC"], ["id", "DESC"]],
      recommend: [["sort_order", "DESC"], ["created_at", "DESC"], ["id", "DESC"]],
    };
    const order = orderMap[sort] || orderMap.latest;

    const article = await Article.unscoped().findAndCountAll({
      offset: (page - 1) * limit,
      limit: +limit,
      where: articleFilter,
      order,
      attributes: { exclude: ["content", "toc", "updated_at", "deleted_at", ...(publicOnly ? ["review_comment"] : [])] },
      include: [
        { model: Category, as: "category", attributes: ["id", "name", "p_id"] },
        { model: User, as: "author", attributes: ["id", "username"] },
      ],
      distinct: true,
    });

    const total_pages = Math.ceil(article.count / limit);
    return {
      list: article.rows,
      meta: {
        page,
        limit,
        total: article.count,
        total_pages,
        has_next_page: page < total_pages,
      },
    };
  }

  // 热门文章：按浏览量倒序，仅返回已发布
  static async hot(limit = 10) {
    return await Article.findAll({
      where: { status: "published" },
      order: [
        ["browse_num", "DESC"],
        ["favorite_num", "DESC"],
        ["id", "DESC"],
      ],
      limit: +limit,
      attributes: ["id", "title", "description", "img_url", "browse_num", "favorite_num", "published_at"],
      include: [{ model: Category, as: "category", attributes: ["id", "name"] }],
    });
  }

  // 归档页：已发布文章列表（含创建时间，供前端按年月分组）
  static async archiveList() {
    return await Article.unscoped().findAll({
      where: { status: "published" },
      attributes: ["id", "title", "published_at", "created_at"],
      order: [["created_at", "DESC"], ["id", "DESC"]],
    });
  }

  // 归档：按年月分组统计已发布文章数
  static async archive() {
    const result = await Article.unscoped().findAll({
      attributes: [
        [Article.sequelize.fn("YEAR", Article.sequelize.col("created_at")), "year"],
        [Article.sequelize.fn("MONTH", Article.sequelize.col("created_at")), "month"],
        [Article.sequelize.fn("COUNT", Article.sequelize.col("id")), "count"],
      ],
      where: { status: "published" },
      group: ["year", "month"],
      order: [
        ["year", "DESC"],
        ["month", "DESC"],
      ],
      raw: true,
    });
    return result.map((r) => ({
      year: Number(r.year),
      month: Number(r.month),
      count: Number(r.count),
    }));
  }

  // 文章详情：关联分类、用户、评论数
  static async detail(id, { publicOnly = false } = {}) {
    const where = { id };
    if (publicOnly) where.status = "published";
    const article = await Article.findOne({ where });
    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }

    // 关联分类
    const category = article.category_id
      ? await Category.findByPk(article.category_id, { attributes: ["id", "name"] })
      : null;
    article.setDataValue("category_info", category);

    // 关联用户
    const user = article.user_id
      ? await User.findByPk(article.user_id, { attributes: ["id", "username", "email"] })
      : null;
    article.setDataValue("user_info", user);

    // 评论数
    const commentCount = await Comment.count({
      where: { article_id: id, status: "approved" },
    });
    article.setDataValue("comment_count", commentCount);

    // 上下篇：只取已发布文章，按 id 顺序
    const prev = await Article.findOne({
      where: { id: { [Op.lt]: id }, status: "published" },
      order: [["id", "DESC"]],
      attributes: ["id", "title"],
    });
    const next = await Article.findOne({
      where: { id: { [Op.gt]: id }, status: "published" },
      order: [["id", "ASC"]],
      attributes: ["id", "title"],
    });
    article.setDataValue("prev", prev);
    article.setDataValue("next", next);

    // 审核意见是内部信息，公开详情不返回
    if (publicOnly) {
      article.setDataValue("review_comment", undefined);
    }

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
  /**
   * 是否全视角角色：能查看所有作者的文章（列表、详情）。
   * 前提：req.auth.roles 已由 auth 中间件加载（adminList / adminDetail 用 hasPermission 中间件，已加载）。
   */
  static _isFullView(req) {
    const roles = req.auth?.roles || new Set();
    return FULL_VIEW_ROLES.some((code) => roles.has(code));
  }

  /**
   * 状态流转权限校验：
   * 每个合法流转单独判断「来源状态 + 目标状态 + 权限码 + 归属」，未覆盖的流转一律拒绝。
   *
   * 合法流转表（唯一合法流程，跳过中间状态的流转非法）：
   * - draft → pending      : content:create 或 content:update，必须本人（提交审核）
   * - rejected → pending   : content:create 或 content:update，必须本人（重新提交审核）
   * - pending → draft      : content:update，必须本人（撤回）
   * - reviewing → draft    : content:update，必须本人（撤回）
   * - published → draft    : content:publish，不限本人（下架）
   * - pending → reviewing  : content:review，不限本人（开始审核）
   * - reviewing → published: content:review，不限本人（审核通过）
   * - reviewing → rejected : content:review，不限本人（审核驳回）
   * - draft → published    : content:publish，不限本人（直接发布）
   * - pending → published  : content:publish，不限本人（直接发布）
   *
   * 非法流转举例（一律 403 "不允许的状态流转"）：
   * - draft → reviewing（跳过 pending）
   * - draft → rejected（草稿被驳回无意义）
   * - pending → rejected（跳过 reviewing）
   * - published → pending / reviewing（已发布不能回到中间状态）
   * - rejected → draft / reviewing / published（驳回只能重新提交审核）
   *
   * 说明：
   * - content:review 和 content:publish 是两个独立权限，不能互相兜底。
   * - 提交/撤回 语义是作者处理自己的稿子，必须本人操作。
   */
  static _ensureStatusPermission(req, current, toStatus) {
    const fromStatus = current.status;
    if (!toStatus || toStatus === fromStatus) return;

    const permissions = req.auth?.permissions || new Set();
    const allowed = (code) => permissions.has(code);
    const isOwner = Number(current.user_id) === Number(req.auth.uid);

    // 提交审核：draft / rejected → pending（本人，create 或 update）
    if (toStatus === "pending") {
      if (!["draft", "rejected"].includes(fromStatus)) {
        throw new global.errs.Forbidden("不允许的状态流转");
      }
      if (!allowed("content:create") && !allowed("content:update")) {
        throw new global.errs.Forbidden("没有提交文章的权限");
      }
      if (!isOwner) {
        throw new global.errs.Forbidden("只能提交自己的文章");
      }
      return;
    }

    // 撤回 / 下架：pending / reviewing / published → draft
    // 前两个是作者撤回（content:update + 本人），published 是发布者下架（content:publish，不限本人）
    if (toStatus === "draft") {
      if (["pending", "reviewing"].includes(fromStatus)) {
        if (!allowed("content:update")) {
          throw new global.errs.Forbidden("没有撤回文章的权限");
        }
        if (!isOwner) {
          throw new global.errs.Forbidden("只能撤回自己的文章");
        }
        return;
      }
      if (fromStatus === "published") {
        if (!allowed("content:publish")) {
          throw new global.errs.Forbidden("没有下架文章的权限");
        }
        return;
      }
      throw new global.errs.Forbidden("不允许的状态流转");
    }

    // 开始审核：pending → reviewing（review）
    if (fromStatus === "pending" && toStatus === "reviewing") {
      if (!allowed("content:review")) {
        throw new global.errs.Forbidden("没有审核文章的权限");
      }
      return;
    }

    // 审核通过：reviewing → published（review）
    if (fromStatus === "reviewing" && toStatus === "published") {
      if (!allowed("content:review")) {
        throw new global.errs.Forbidden("没有审核文章的权限");
      }
      return;
    }

    // 审核驳回：reviewing → rejected（review）
    if (fromStatus === "reviewing" && toStatus === "rejected") {
      if (!allowed("content:review")) {
        throw new global.errs.Forbidden("没有审核文章的权限");
      }
      return;
    }

    // 直接发布：draft / pending → published（publish）
    if (toStatus === "published") {
      if (!["draft", "pending"].includes(fromStatus)) {
        throw new global.errs.Forbidden("不允许的状态流转");
      }
      if (!allowed("content:publish")) {
        throw new global.errs.Forbidden("没有发布文章的权限");
      }
      return;
    }

    // 未覆盖的流转：拒绝
    throw new global.errs.Forbidden("不允许的状态流转");
  }

  /**
   * 内容字段权限 + owner 检查 + 审核意见权限检查：
   * - 只改状态（审核/发布）时不走这里（走 _ensureStatusPermission）
   * - 修改标题/正文等内容字段时：必须 content:update，并且只能改自己的文章
   * - 修改 review_comment（审核意见）时：必须 content:review，不限 owner
   */
  static _ensureContentPermission(req, current, body) {
    const editFields = [
      "title", "description", "img_url", "seo_keyword",
      "comment_switch", "sort_order", "category_id", "content", "tocList",
    ];
    const needUpdate = editFields.some((field) => body[field] !== undefined);
    const permissions = req.auth?.permissions || new Set();

    if (body.review_comment !== undefined && !permissions.has("content:review")) {
      throw new global.errs.Forbidden("没有填写审核意见的权限");
    }

    if (!needUpdate) return;

    if (!permissions.has("content:update")) {
      throw new global.errs.Forbidden("没有编辑文章的权限");
    }
    
    if (Number(current.user_id) !== Number(req.auth.uid)) {
      throw new global.errs.Forbidden("只能编辑自己的文章");
    }
  }

  // 创建文章
  static async create(req) {
    const body = req.v.get("body");
    const status = body.status || "draft";

    // 用 _ensureStatusPermission 统一校验状态流转：
    // 创建时相当于 status = "draft"（新文章初始草稿），user_id 是当前用户
    // 合法：draft → draft / pending / published
    // 非法：draft → reviewing / rejected（会被拒）
    this._ensureStatusPermission(req, { status: "draft", user_id: req.auth.uid }, status);

    const category = await Category.findByPk(body.category_id);
    if (!category) {
      throw new global.errs.NotFound("分类不存在");
    }
    if (await ArticleDao.isExist(body.title, "title")) {
      throw new global.errs.Existing("文章标题已存在");
    }

    return await ArticleDao.create({
      user_id: req.auth.uid,
      title: body.title,
      description: body.description,
      img_url: body.img_url || null,
      seo_keyword: body.seo_keyword,
      status,
      comment_switch: body.comment_switch !== undefined ? body.comment_switch : 1,
      sort_order: body.sort_order || 1,
      category_id: body.category_id,
      content: body.content,
      toc: JSON.stringify(transferByTocList(body.tocList || [])),
    });
  }

  // 删除文章：纯权限（路由 content:delete），任何人的文章都能删
  static async destroy(req) {
    const id = req.v.get("body.id");
    const article = await ArticleDao.findById(id);
    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    if (!["draft", "rejected"].includes(article.status)) {
      throw new global.errs.Forbidden("只能删除草稿或已驳回的文章");
    }
    await ArticleDao.destroy(id);
    return { id };
  }

  // 更新文章
  static async update(req) {
    const body = req.v.get("body");
    const id = body.id;

    const current = await ArticleDao.findById(id);
    if (!current) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    if (body.category_id) {
      const category = await Category.findByPk(body.category_id);
      if (!category) {
        throw new global.errs.NotFound("分类不存在");
      }
    }
    if (body.title !== undefined && (await ArticleDao.isExist({ id, title: body.title }, "id,title"))) {
      throw new global.errs.Existing("文章标题已存在");
    }

    // 字段权限 + owner 检查 + 状态流转权限
    this._ensureContentPermission(req, current, body);
    this._ensureStatusPermission(req, current, body.status);

    const data = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.img_url !== undefined) data.img_url = body.img_url;
    if (body.seo_keyword !== undefined) data.seo_keyword = body.seo_keyword;
    if (body.status !== undefined) data.status = body.status;
    if (body.review_comment !== undefined) data.review_comment = body.review_comment;
    if (body.comment_switch !== undefined) data.comment_switch = body.comment_switch;
    if (body.sort_order !== undefined) data.sort_order = body.sort_order;
    if (body.category_id !== undefined) data.category_id = body.category_id;
    if (body.content !== undefined) data.content = body.content;
    if (body.tocList !== undefined) data.toc = JSON.stringify(transferByTocList(body.tocList || []));

    // 发布时间跟随状态切换：
    // 下架（published -> 其他）清空；
    // 发布/重新上架（其他 -> published）写入当前时间；
    // 状态没变时（比如只改内容）保留原发布时间。
    if (body.status !== undefined && body.status !== current.status) {
      data.published_at = body.status === "published" ? new Date() : null;
    }

    await ArticleDao.update(id, data);
    return await ArticleDao.detail(id);
  }

  // 公开列表：无论请求传什么 status，都只返回已发布
  static async list(req) {
    return await ArticleDao.list(req.v.get("query"), { publicOnly: true });
  }

  // 后台列表：需要 content:read，非全视角角色强制只查自己的文章
  static async adminList(req) {
    const query = { ...req.v.get("query") };
    if (!this._isFullView(req)) {
      query.user_id = req.auth.uid;
    }
    return await ArticleDao.list(query, { publicOnly: false });
  }

  // 公开详情：未发布一律 404
  static async detail(req) {
    const id = req.v.get("query.id");
    const article = await ArticleDao.detail(id, { publicOnly: true });
    await ArticleDao.updateBrowse(id, (article.browse_num || 0) + 1);
    return article;
  }

  // 后台详情：需要 content:read，非全视角角色访问别人的文章返回 404
  static async adminDetail(req) {
    const article = await ArticleDao.detail(req.v.get("query.id"));
    if (!this._isFullView(req) && Number(article.user_id) !== Number(req.auth.uid)) {
      throw new global.errs.NotFound("没有找到相关文章");
    }
    return article;
  }

  // 点赞/取消点赞文章（登录用户）
  static async favorite(req) {
    const id = req.v.get("path.id");
    const uid = req.auth.uid;

    const article = await Article.findByPk(id);
    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }

    const existing = await ArticleFavorite.findOne({
      where: { user_id: uid, article_id: id },
    });

    let favorited;
    if (existing) {
      await existing.destroy();
      favorited = false;
    } else {
      await ArticleFavorite.create({ user_id: uid, article_id: id });
      favorited = true;
    }

    article.favorite_num = Math.max(
      0,
      (article.favorite_num || 0) + (favorited ? 1 : -1)
    );
    await article.save();

    return { favorited, count: article.favorite_num };
  }

  // 查询当前用户是否点过赞
  static async favoriteStatus(req) {
    const id = req.v.get("path.id");
    const uid = req.auth.uid;

    const [row, article] = await Promise.all([
      ArticleFavorite.findOne({ where: { user_id: uid, article_id: id } }),
      Article.findByPk(id, { attributes: ["id", "favorite_num"] }),
    ]);

    if (!article) {
      throw new global.errs.NotFound("没有找到相关文章");
    }

    return { favorited: !!row, count: article.favorite_num || 0 };
  }

  // 详情（id 从 query 取，浏览数 +1）
  static async hot(req) {
    const limit = req.v.get("query.limit") || 10;
    return await ArticleDao.hot(limit);
  }

  static async archive(req) {
    return await ArticleDao.archive();
  }

  // 归档页文章列表（公开，仅已发布）
  static async archiveList(req) {
    return await ArticleDao.archiveList();
  }
}

module.exports = {
  ArticleDao,
  ArticleService,
};