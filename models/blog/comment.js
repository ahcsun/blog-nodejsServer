const { DataTypes, Model } = require("sequelize");
const { sqManager } = require("@core/mysql");

// 定义文章模型
class Comment extends Model {}

// 初始评论模型
Comment.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: '评论id'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: "评论内容",
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isEmail: true,
      },
      comment: "匿名评论时，填的联系邮箱",
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "评论用户id,0-代表匿名回复",
      // 外键约束在关联部分定义
    },
    article_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      comment: "关联的评论文章id",
      // 外键约束在关联部分定义
    },
    status: {
      type: DataTypes.ENUM("approved", "pending", "spam"),
      allowNull: false,
      defaultValue: "pending",
      comment: "评论状态: approved(已审核通过), pending(待审核), spam(垃圾评论)",
    },
    // 父评论ID：用于实现评论回复功能
    p_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      comment: "父评论ID，用于实现评论回复功能，为空表示顶级评论",
    },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Comment",
    tableName: "blog_comments",
    indexes: [
      {
        name: "idx_article_id_status",
        fields: ["article_id", "status"],
        comment: "加速按文章ID和状态查询评论，常用于文章详情页加载已审核评论",
      },
      {
        name: "idx_created_at",
        fields: ["created_at"],
        comment: "加速按创建时间查询评论，常用于后台评论管理",
      },
      {
        name: "idx_p_id",
        fields: ["p_id"],
        comment: "加速按父评论ID查询回复，用于构建评论树",
      },
    ],
  }
);

sqManager.initTable(Comment);

module.exports = {
  Comment,
};
