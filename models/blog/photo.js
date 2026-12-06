const { sqManager } = require("@core/mysql");
const { Model, DataTypes } = require("sequelize");

class Photo extends Model {}

Photo.init(
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true, comment: "照片id" },
    group_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, comment: "所属照片组id" },
    album_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, comment: "所属相册id" },
    url: { type: DataTypes.STRING(500), allowNull: false, comment: "照片url" },
    title: { type: DataTypes.STRING(100), allowNull: true, comment: "照片标题" },
    taken_at: { type: DataTypes.DATE, allowNull: true, comment: "单张照片的拍摄时间" },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, comment: "上传用户id" },
  },
  {
    sequelize: sqManager.getConnection(),
    modelName: "Photo",
    tableName: "blog_photos",
    indexes: [
      { fields: ["album_id"] },
      { fields: ["group_id"] },
      { fields: ["user_id"] },
    ],
  }
);

sqManager.initTable(Photo);

module.exports = { Photo };