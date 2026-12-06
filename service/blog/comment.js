const { Op } = require("sequelize");
const { Comment } = require("@models/blog/comment");
const { Article } = require("@models/blog/article");
const { User } = require("@models/user");
const { isArray, unique } = require("@lib/utils");

class CommentDao {
  static async create(data) {
    return await Comment.create(data);
  }

  static async destroy(id) {
    return await Comment.destroy({ where: { id } });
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
      is_replay = 0,
      is_article = 0,
      is_user = 0,
    } = params;

    const finner = {};
    if (id) finner.id = id;
    if (article_id) finner.article_id = article_id;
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
    if (parseInt(is_replay, 10) === 1) rows = await CommentDao._handleReply(rows);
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
  static async targetComment(params = {}) {
    const {
      article_id = 0,
      user_id = 0,
      is_replay = 0,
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
    if (parseInt(is_replay, 10) === 1) rows = await CommentDao._handleReply(rows);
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
    const finner = { where: { id: {} } };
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
      Object.keys(replyData).forEach((key) => {
        const userIds = [
          ...replyData[key].map((item) => item.user_id),
        ];
        CommentDao.getUserData(unique(userIds)).then((userData) => {
          replyData[key].forEach((item) => {
            item.setDataValue("user_info", userData[item.user_id] || null);
          });
        });
      });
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
    await CommentDao.destroy(id);
    return { id };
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

  // 评论列表
  static async list(req) {
    const query = req.v.get("query");
    return await CommentDao.list(query);
  }

  // 评论详情
  static async detail(req) {
    const id = req.v.get("path.id") || req.v.get("query.id");
    const comment = await CommentDao.findById(id);
    if (!comment) {
      throw new global.errs.NotFound("没有找到相关评论");
    }
    return comment;
  }

  // 关联目标下的评论
  static async targetList(req) {
    const query = req.v.get("query");
    return await CommentDao.targetComment(query);
  }
}

module.exports = {
  CommentDao,
  CommentService,
};