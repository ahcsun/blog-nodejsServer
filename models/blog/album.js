const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

class Album extends Model {}

Album.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, comment: "相册id" },
    title: { type: DataTypes.STRING(100), allowNull: false, comment: "相册标题" },
    description: { type: DataTypes.STRING(500), allowNull: true, comment: "相册描述" },
    cover: { type: DataTypes.STRING(500), allowNull: true, comment: "相册封面图" },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, comment: "创建用户id" },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Album",
    tableName: "blog_albums",
    indexes: [{ fields: ["user_id"] }],
  }
);

sqManager.initTable(Album);

module.exports = { Album };