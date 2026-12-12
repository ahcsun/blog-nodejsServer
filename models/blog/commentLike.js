const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 评论点赞记录：一个用户对一条评论只能有一条
class CommentLike extends Model {}

CommentLike.init(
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
    comment_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "评论id",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "CommentLike",
    tableName: "blog_comment_likes",
    // 点赞记录取消点赞时要物理删除，否则唯一索引会被软删除记录占用
    paranoid: false,
    indexes: [
      { unique: true, fields: ["user_id", "comment_id"] },
      { fields: ["comment_id"] },
    ],
  }
);

sqManager.initTable(CommentLike);

module.exports = { CommentLike };
