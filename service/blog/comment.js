const { Op } = require("sequelize");
const { Comment } = require("@models/blog/comment");
const { Article } = require("@models/blog/article");
const { User } = require("@models/user");
const { CommentLike } = require("@models/blog/commentLike");
const { isArray, unique } = require("@lib/utils");

// 空分页结构（无权限或无数据时直接返回）
const EMPTY_PAGE_META = {
  current_page: 1,
  per_page: 10,
  count: 0,
  total: 0,
  total_pages: 0,
};

class CommentDao {
  static async create(data) {
    return await Comment.create(data);
  }

  static async destroy(id) {
    return await Comment.destroy({ where: { id } });
  }

  // 删除评论及其所有后代回复（软删除，保留审计数据）
  static async destroyTree(id) {
    const all = await Comment.findAll({
      attributes: ["id", "p_id"],
      where: { article_id: (await Comment.findByPk(id))?.article_id },
    });
    const childrenMap = new Map();
    all.forEach((item) => {
      const parent = item.p_id || 0;
      if (!childrenMap.has(parent)) childrenMap.set(parent, []);
      childrenMap.get(parent).push(item.id);
    });

    const ids = [];
    const stack = [id];
    while (stack.length) {
      const current = stack.pop();
      if (!current || ids.includes(current)) continue;
      ids.push(current);
      for (const child of childrenMap.get(current) || []) stack.push(child);
    }

    await Comment.destroy({ where: { id: ids } });
    return ids;
  }

  static async findById(id) {
    return await Comment.findByPk(id);
  }

  static async update(id, data) {
    return await Comment.update(data, { where: { id } });
  }

  // 评论列表
  static async list(params = {}) {
    const {
      page = 1,
      page_size = 10,
      article_id,
      user_id,
      status,
      content,
      id,
      is_reply = 0,
      is_article = 0,
      is_user = 0,
    } = params;

    const finner = {};
    if (id) finner.id = id;
    if (article_id) finner.article_id = Array.isArray(article_id) ? { [Op.in]: article_id } : article_id;
    if (user_id) finner.user_id = user_id;
    if (status) finner.status = status;
    if (content) finner.content = { [Op.like]: `%${content}%` };

    const comment = await Comment.unscoped().findAndCountAll({
      limit: page_size,
      offset: (page - 1) * page_size,
      where: finner,
      order: [["created_at", "DESC"]],
      attributes: { exclude: ["updated_at", "deleted_at"] }, // 覆盖 defaultScope，保留 created_at
    });

    let rows = comment.rows;
    if (parseInt(is_reply, 10) === 1) rows = await CommentDao._handleReply(rows);
    if (parseInt(is_article, 10) === 1) rows = await CommentDao._handleArticle(rows);
    if (parseInt(is_user, 10) === 1) rows = await CommentDao._handleUser(rows);

    return {
      list: rows,
      meta: {
        current_page: parseInt(page),
        per_page: parseInt(page_size),
        count: comment.count,
        total: comment.count,
        total_pages: Math.ceil(comment.count / page_size),
      },
    };
  }

  // 关联目标下的评论（文章下的评论列表）
  // 某文章下全部已审核评论（平铺，前端构建任意层级评论树）
  static async targetCommentFlat(articleId) {
    return await Comment.findAll({
      where: { article_id: articleId, status: "approved" },
      order: [["created_at", "ASC"], ["id", "ASC"]],
      limit: 500,
    });
  }

  static async targetComment(params = {}) {
    const {
      article_id = 0,
      user_id = 0,
      is_reply = 0,
      is_article = 0,
      is_user = 0,
      page_size = 10,
      status,
      page = 1,
      desc = "created_at",
    } = params;

    const finner = {};
    if (user_id) finner.user_id = user_id;
    if (article_id) finner.article_id = article_id;
    if (status !== undefined) finner.status = status;

    const comment = await Comment.findAndCountAll({
      where: finner,
      limit: page_size,
      offset: (page - 1) * page_size,
      order: [[desc, "DESC"]],
    });

    let rows = comment.rows;
    if (parseInt(is_reply, 10) === 1) rows = await CommentDao._handleReply(rows);
    if (parseInt(is_article, 10) === 1) rows = await CommentDao._handleArticle(rows);
    if (parseInt(is_user, 10) === 1) rows = await CommentDao._handleUser(rows);

    return {
      data: rows,
      meta: {
        current_page: parseInt(page),
        per_page: 10,
        count: comment.count,
        total: comment.count,
        total_pages: Math.ceil(comment.count / 10),
      },
    };
  }

  // 查回复
  static async getReplyData(ids) {
    const finner = {
      where: { status: "approved" },
      attributes: ["id", "content", "p_id", "status", "user_id", "created_at"],
    };
    const isArrayIds = isArray(ids);
    if (isArrayIds) {
      finner.where.p_id = { [Op.in]: ids };
    } else if (ids) {
      finner.where.p_id = ids;
    }

    const fn = isArrayIds ? "findAll" : "findOne";
    const res = await Comment[fn](finner);

    if (isArrayIds) {
      const reply = {};
      res.forEach((item) => {
        if (reply[item.p_id]) reply[item.p_id].push(item);
        else reply[item.p_id] = [item];
      });
      return reply;
    }
    return res;
  }

  // 查文章
  static async getArticleData(ids) {
    const finner = { where: {}, attributes: ["id", "title"] };
    const isArrayIds = isArray(ids);
    if (isArrayIds) finner.where.id = { [Op.in]: ids };
    else if (ids) finner.where.id = ids;

    if (isArrayIds) {
      const res = await Article.findAll(finner);
      const article = {};
      res.forEach((item) => { article[item.id] = item; });
      return article;
    }
    return await Article.findOne(finner);
  }

  // 查用户
  static async getUserData(ids) {
    if (ids === 0) return null;
    const finner = { where: { id: {} }, attributes: { exclude: ["password"] } };
    const isArrayIds = isArray(ids);
    if (isArrayIds) finner.where.id = { [Op.in]: ids };
    else if (ids) finner.where.id = ids;

    const fn = isArrayIds ? "findAll" : "findOne";
    const res = await User[fn](finner);

    if (isArrayIds) {
      const user = {};
      res.forEach((item) => { user[item.id] = item; });
      return user;
    }
    return res;
  }

  static _setCommentByDataValue(comment, data = {}, id = "id", key = "key") {
    if (isArray(comment)) {
      comment.forEach((item) => {
        item.setDataValue(key, data[item[id]] || null);
      });
    } else {
      comment.setDataValue(key, data);
    }
    return comment;
  }

  static async _handleReply(comment) {
    const isArrayData = isArray(comment);
    const commentIds = isArrayData ? unique(comment.map((c) => c.id)) : comment.id;
    const replyData = await CommentDao.getReplyData(commentIds);

    if (isArrayData) {
      for (const key of Object.keys(replyData)) {
        const userIds = [...replyData[key].map((item) => item.user_id)];
        const userData = await CommentDao.getUserData(unique(userIds));
        replyData[key].forEach((item) => {
          item.setDataValue("user_info", userData[item.user_id] || null);
        });
      }
    }
    return CommentDao._setCommentByDataValue(comment, replyData, "id", "reply_list");
  }

  static async _handleArticle(comment) {
    const isArrayData = isArray(comment);
    const articleIds = isArrayData ? unique(comment.map((c) => c.article_id)) : comment.article_id;
    const articleData = await CommentDao.getArticleData(articleIds);
    return CommentDao._setCommentByDataValue(comment, articleData, "article_id", "article");
  }

  static async _handleUser(comment) {
    const isArrayData = isArray(comment);
    const userIds = isArrayData
      ? unique(comment.map((c) => c.user_id))
      : comment.user_id;
    const userData = await CommentDao.getUserData(userIds);
    return CommentDao._setCommentByDataValue(comment, userData, "user_id", "user_info");
  }
}

class CommentService {
  // 创建评论
  static async create(req) {
    const body = req.v.get("body");

    const article = await Article.findByPk(body.article_id);
    if (!article) {
      throw new global.errs.NotFound("文章不存在");
    }
    // 未发布文章不接收评论，避免通过已知 id 给草稿/待审文章制造评论
    if (article.status !== "published") {
      throw new global.errs.NotFound("文章不存在");
    }

    if (body.p_id) {
      const parent = await CommentDao.findById(body.p_id);
      if (!parent || Number(parent.article_id) !== Number(body.article_id)) {
        throw new global.errs.ParametersException("回复的评论不存在");
      }
      if (parent.status !== "approved") {
        throw new global.errs.Forbidden("只能回复已审核通过的评论");
      }
    }

    const data = {
      content: body.content,
      article_id: body.article_id,
      user_id: req.auth.uid,
      email: body.email || (await User.findByPk(req.auth.uid))?.email || "anonymous@example.com",
      status: "pending",
      p_id: body.p_id || null,
    };
    return await CommentDao.create(data);
  }

  // 删除评论
  static async destroy(req) {
    const id = req.v.get("body.id");
    if (!(await CommentDao.findById(id))) {
      throw new global.errs.NotFound("没有找到相关评论");
    }
    const deletedIds = await CommentDao.destroyTree(id);
    return { id, deletedIds };
  }

  // 删除自己的评论
  static async destroyOwn(req) {
    const id = req.v.get("path.id");
    const comment = await CommentDao.findById(id);
    if (!comment) {
      throw new global.errs.NotFound("没有找到相关评论");
    }
    if (comment.user_id !== req.auth.uid) {
      throw new global.errs.Forbidden("只能删除自己的评论");
    }
    const deletedIds = await CommentDao.destroyTree(id);
    return { id, deletedIds };
  }

  // 更新评论（审核状态）
  static async update(req) {
    const body = req.v.get("body");
    const comment = await CommentDao.findById(body.id);
    if (!comment) {
      throw new global.errs.NotFound("没有找到相关评论");
    }
    const data = {};
    if (body.status !== undefined) data.status = body.status;
    if (body.content !== undefined) data.content = body.content;
    await CommentDao.update(body.id, data);
    return await CommentDao.findById(body.id);
  }

  // 后台评论列表：非全视角色只能看自己文章下的评论
  static async list(req) {
    const query = { ...req.v.get("query") };
    const permissions = req.auth?.permissions || new Set();

    if (!permissions.has("content:read-all")) {
      // 没有全览权限，只能看自己文章下的评论
      const myArticles = await Article.findAll({
        where: { user_id: req.auth.uid },
        attributes: ["id"],
        raw: true,
      });
      const articleIds = myArticles.map((a) => a.id);

      if (query.article_id) {
        // 用户指定文章：不是自己的 → 直接返回空
        if (!articleIds.includes(Number(query.article_id))) {
          return { list: [], meta: EMPTY_PAGE_META };
        }
        // 是自己的：保留 query.article_id（单值），DAO 精确匹配
      } else {
        // 没指定文章：限定自己文章下的评论；用户没文章 → 直接返回空
        if (!articleIds.length) {
          return { list: [], meta: EMPTY_PAGE_META };
        }
        query.article_id = articleIds;  // 数组，DAO 走 IN
      }
    }

    return await CommentDao.list(query);
  }

  // 公开评论列表：匿名/其他用户只能看 approved；登录用户可看自己的 pending
  static async listPublic(req) {
    const query = { ...req.v.get("query") };
    const uid = req.auth?.uid;
    const isSelf = uid && Number(query.user_id) === Number(uid);
    if (!isSelf) query.status = "approved";
    return await CommentDao.list(query);
  }

  // 通用详情（不做权限隔离，供通用场景使用）
  static async detail(req) {
    const id = req.v.get("path.id") || req.v.get("query.id");
    const comment = await CommentDao.findById(id);
    if (!comment) {
      throw new global.errs.NotFound("没有找到相关评论");
    }
    return comment;
  }

  // 后台详情：非全视角色只能看自己文章下的评论
  static async adminDetail(req) {
    const comment = await this.detail(req);
    const permissions = req.auth?.permissions || new Set();
    if (!permissions.has("content:read-all")) {
      const article = await Article.findByPk(comment.article_id);
      if (!article || Number(article.user_id) !== Number(req.auth.uid)) {
        throw new global.errs.NotFound("没有找到相关评论");
      }
    }
    return comment;
  }

  // 公开评论详情：只允许 approved
  static async detailPublic(req) {
    const comment = await this.detail(req);
    if (comment.status !== "approved") {
      throw new global.errs.NotFound("没有找到相关评论");
    }
    return comment;
  }

  // 关联目标下的评论：补充点赞数和当前用户是否已点赞
  static async targetList(req) {
    // 文章详情页的公开评论，只返回 approved，并返回整篇文章的全部评论
    const query = req.v.get("query");
    const articleId = Number(query.article_id);
    if (!articleId) {
      throw new global.errs.ParametersException("文章ID需要正整数");
    }

    let rows = await CommentDao.targetCommentFlat(articleId);
    rows = await CommentDao._handleUser(rows);

    const ids = rows.map((row) => row.id);
    const result = {
      data: rows,
      meta: {
        total: rows.length,
      },
    };
    if (!ids.length) return result;

    const counts = await CommentLike.findAll({
      attributes: [
        "comment_id",
        [CommentLike.sequelize.fn("COUNT", CommentLike.sequelize.col("id")), "count"],
      ],
      where: { comment_id: { [Op.in]: ids } },
      group: ["comment_id"],
      raw: true,
    });

    const countMap = {};
    counts.forEach((item) => {
      countMap[item.comment_id] = Number(item.count);
    });

    const likedSet = new Set();
    if (req.auth?.uid) {
      const likedRows = await CommentLike.findAll({
        attributes: ["comment_id"],
        where: { user_id: req.auth.uid, comment_id: { [Op.in]: ids } },
        raw: true,
      });
      likedRows.forEach((item) => likedSet.add(item.comment_id));
    }

    rows.forEach((row) => {
      row.setDataValue("like_count", countMap[row.id] || 0);
      row.setDataValue("liked", likedSet.has(row.id));
    });

    return result;
  }

  // 点赞/取消点赞评论
  static async like(req) {
    const id = req.v.get("path.id");
    const uid = req.auth.uid;

    const comment = await CommentDao.findById(id);
    if (!comment || comment.status !== "approved") {
      throw new global.errs.NotFound("没有找到相关评论");
    }

    const existing = await CommentLike.findOne({
      where: { user_id: uid, comment_id: id },
    });

    if (existing) {
      await existing.destroy();
    } else {
      await CommentLike.create({ user_id: uid, comment_id: id });
    }

    const count = await CommentLike.count({ where: { comment_id: id } });
    return { liked: !existing, count };
  }
}

module.exports = {
  CommentDao,
  CommentService,
};