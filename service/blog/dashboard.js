const { Op } = require("sequelize");
const { Article } = require("@models/blog/article");
const { Comment } = require("@models/blog/comment");
const { Album } = require("@models/blog/album");
const { User } = require("@models/user");

class DashboardService {
  static async stats() {
    const [articleCount, commentCount, albumCount, userCount] = await Promise.all([
      Article.count(),
      Comment.count(),
      Album.count(),
      User.count(),
    ]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayArticle = await Article.count({
      where: { created_at: { [Op.gte]: todayStart } },
    });

    const recentArticles = await Article.findAll({
      attributes: ["id", "title", "browse_num", "created_at"],
      order: [["id", "DESC"]],
      limit: 5,
    });

    return {
      stats: [
        { label: "文章总数", value: articleCount, icon: "Document" },
        { label: "评论总数", value: commentCount, icon: "ChatDotSquare" },
        { label: "相册数", value: albumCount, icon: "Picture" },
        { label: "用户数", value: userCount, icon: "User" },
      ],
      todayArticle,
      recentArticles: recentArticles.map((a) => ({
        id: a.id,
        title: a.title,
        view_count: a.browse_num,
        created_at: a.created_at,
      })),
    };
  }
}

module.exports = { DashboardService };