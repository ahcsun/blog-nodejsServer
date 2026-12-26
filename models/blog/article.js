const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

// 定义文章模型
class Article extends Model {}

// 初始文章模型
Article.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
      comment: '文章的唯一标识符，自增主键'
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: "文章标题",
    },
    description: {
      type: DataTypes.STRING(500),
      allowNull: false,
      comment: "文章简介",
    },
    seo_keyword: {
      type: DataTypes.STRING(500),
      allowNull: false,
      comment: "文章SEO关键字",
    },
    img_url: {
      type: DataTypes.STRING(2048),
      comment: "文章封面图URL",
    },
    content: {
      type: DataTypes.TEXT('medium'),
      allowNull: false,
      comment: "文章内容",
    },
    toc: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: "标题目录",
    },
    browse_num: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      comment: "文章浏览次数",
    },
    favorite_num: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      comment: "文章点赞次数",
    },
    sort_order: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 1,
      comment: "排序编号,默认1,数值越大排越前,相等则自然排序",
    },
    review_comment: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: "审核意见，仅后台审核时使用",
    },
    status: {
      type: DataTypes.ENUM("published", "draft", "pending", "reviewing", "rejected"),
      allowNull: false,
      defaultValue: "draft",
      comment: "文章状态: published(已发布), draft(草稿), pending(待审核), reviewing(审核中), rejected(已驳回)",
    },
    comment_switch: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
      comment: "评论展示状态：0-关闭评论,1-开启评论",
    },
    published_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: "文章发布时间，当状态变为published时自动设置",
    },
    user_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      // 外键约束在关联部分定义
    },
    category_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      // 外键约束在关联部分定义
    }
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Article",
    tableName: "blog_articles",
    indexes: [
      {
        name: "idx_user_id",
        fields: ["user_id"],
        comment: "加速按用户ID查询文章",
      },
      {
        name: "idx_category_id",
        fields: ["category_id"],
        comment: "加速按分类ID查询文章",
      },
      {
        name: "idx_status_published_at",
        fields: ["status", "published_at"],
        comment: "加速按状态和发布时间查询文章列表",
      },
    ],
  }
);

sqManager.initTable(Article);

module.exports = {
  Article,
};