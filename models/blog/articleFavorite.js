const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 文章点赞（收藏）记录：一个用户对一篇文章只能有一条
class ArticleFavorite extends Model {}

ArticleFavorite.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "点赞用户id",
    },
    article_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "文章id",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "ArticleFavorite",
    tableName: "blog_article_favorites",
    // 点赞记录取消点赞时要物理删除，否则唯一索引会被软删除记录占用
    paranoid: false,
    indexes: [
      { unique: true, fields: ["user_id", "article_id"] },
      { fields: ["article_id"] },
    ],
  }
);

sqManager.initTable(ArticleFavorite);

module.exports = { ArticleFavorite };
