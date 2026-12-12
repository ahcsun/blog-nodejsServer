/**
 * 用户，角色，权限模块
 */
const { User } = require("./user");
const { Role } = require("./role");
const { Permission } = require("./permission");
const { UserRole } = require("./userRole");
const { RolePermission } = require("./rolePermission");
/**
 * 博客管理模块
 */
const { Category } = require("./blog/category");
const { Article } = require("./blog/article");
const { Comment } = require("./blog/comment");

const { SystemSetting } = require("./system/systemSetting");
const { OperationLog } = require("./system/operationLog");

const { Album } = require("./blog/album");
const { Photo } = require("./blog/photo");
const { PhotoGroup } = require("./blog/photoGroup");

/**
 * https://demopark.github.io/sequelize-docs-Zh-CN/core-concepts/assocs.html
 * A 称为 源 模型,而 B 称为 目标 模型.
 * A.hasOne(B) 关联意味着 A 和 B 之间存在一对一的关系,外键在目标模型(B)中定义.
 * A.belongsTo(B)关联意味着 A 和 B 之间存在一对一的关系,外键在源模型中定义(A).
 * A.hasMany(B) 关联意味着 A 和 B 之间存在一对多关系,外键在目标模型(B)中定义.
 * A.belongsToMany(B, { through: 'C' }) 关联意味着将表 C 用作联结表,在 A 和 B 之间存在多对多关系. 具有外键(例如,aId 和 bId). Sequelize 将自动创建此模型 C(除非已经存在),并在其上定义适当的外键.
 * Foo.belongsToMany(Bar, { through: 'foo_bar', sourceKey: 'name', targetKey: 'title' }); 这将创建带有字段 `fooName` 和 `barTitle` 的联结表 `foo_bar`.
 * A.belongsToMany(B) 包含一个额外的表(联结表),因此 sourceKey 和 targetKey 均可用,其中 sourceKey 对应于A(源)中的某个字段而 targetKey 对应于 B(目标)中的某个字段.
 * belongsToMany中，foreignKey 定义联结关系中源模型的 key,而 otherKey 定义目标模型中的 key
 */

/**
 * sourceKey:用作源表中关联键的字段的名称。默认为源表的主键
 * targetKey:要用作目标表中关联键的字段的名称。默认为目标表的主键
 *
 * otherKey:联接表中外键的名称（表示目标模型）或表示另一列类型定义的对象的名称（有关语法，
 * 请参见“Sequelize.define”）。使用对象时，可以添加“name”属性来设置列的名称。默认为目标的名称+目标的主键
 *
 * foreignKey:目标表中外键的名称，或表示外部列类型定义的对象的名称（有关语法，
 * 请参见'Sequelize.define'。使用对象时，可以添加“name”属性来设置列的名称。默认为源的名称+源的主键
 *
 * belongsTo: 会在源模型上创建外键，并默认创建一个普通索引（非唯一）。
 * hasOne: 会在目标模型上创建外键，并默认创建一个唯一索引（因为是一对一）。
 * hasMany: 会在目标模型上创建外键，并默认创建一个普通索引（一对多，所以外键不唯一）。
 * belongsToMany: 会在连接表上创建两个外键，分别指向两个模型，每个外键都是普通索引。
 *
 * 对于一对一关系，默认创建唯一索引。如果你不希望唯一，可以设置unique: false
 * 对于多对多关系，连接表上的外键默认是普通索引。如果你希望创建复合唯一索引，需要手动在连接模型上定义
 */

/**======================================================= 用户，角色，权限。====================================== */

// 1、用户和角色是多对多关系
User.belongsToMany(Role, {
  through: UserRole, // 通过 UserRole 连接表
  foreignKey: "user_id", // 在连接表中指向 User 的外键
  otherKey: "role_id", // 在连接表中指向 Role 的外键
  as: "roles", // 别名，用于查询
});

Role.belongsToMany(User, {
  through: UserRole,
  foreignKey: "role_id",
  otherKey: "user_id",
  as: "users",
});

// 2、角色和权限是多对多关系
Role.belongsToMany(Permission, {
  through: RolePermission,
  foreignKey: "role_id",
  otherKey: "permission_id",
  as: "permissions",
});

Permission.belongsToMany(Role, {
  through: RolePermission,
  foreignKey: "permission_id",
  otherKey: "role_id",
  as: "roles",
});

// 3、角色自关联 (实现多级角色)
Role.hasMany(Role, {
  foreignKey: "p_id",
  as: "children",
  constraints: false,
});

Role.belongsTo(Role, {
  foreignKey: "p_id",
  as: "parent",
  constraints: false,
});

// 4、用户角色关联与用户是一对多关系
User.hasMany(UserRole, {
  foreignKey: "user_id",
  as: "userRoleAssociations",
});

UserRole.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

// 5、用户角色关联与角色是一对多关系
Role.hasMany(UserRole, {
  foreignKey: "role_id",
  as: "userRoleAssociations",
});

UserRole.belongsTo(Role, {
  foreignKey: "role_id",
  as: "role",
});

// 6、角色权限关联与角色是一对多关系
Role.hasMany(RolePermission, {
  foreignKey: "role_id",
  as: "rolePermissionAssociations",
});

RolePermission.belongsTo(Role, {
  foreignKey: "role_id",
  as: "role",
});

// 7、角色权限关联与权限是一对多关系
Permission.hasMany(RolePermission, {
  foreignKey: "permission_id",
  as: "rolePermissionAssociations",
});

RolePermission.belongsTo(Permission, {
  foreignKey: "permission_id",
  as: "permission",
});

/**=======================================================end====================================== */

/**======================================================= 用户 分类、文章、评论、相册 ====================================== */

// 1. Category 与 Article 的关系 (一对多)
Category.hasMany(Article, {
  foreignKey: "category_id",
  as: "articles", // 别名，用于延迟加载
  comment: "一个分类可以有多篇文章",
});

Article.belongsTo(Category, {
  foreignKey: "category_id",
  as: "category", // 别名，用于延迟加载
  onDelete: "RESTRICT", // 防止删除有文章的分类
  onUpdate: "CASCADE", // 分类ID更新时同步更新文章中的分类ID
  comment: "每篇文章属于一个分类",
});

// 2. Article 与 Comment 的关系 (一对多)
Article.hasMany(Comment, {
  foreignKey: "article_id",
  as: "comments", // 别名，用于延迟加载
  comment: "一篇文章可以有多条评论",
});

Comment.belongsTo(Article, {
  foreignKey: "article_id",
  as: "article", // 别名，用于延迟加载
  onDelete: "CASCADE", // 删除文章时自动删除其所有评论
  onUpdate: "CASCADE", // 文章ID更新时同步更新评论中的文章ID
  comment: "每条评论属于一篇文章",
});

// 3. Comment 自关联 (实现回复功能)
Comment.hasMany(Comment, {
  foreignKey: "p_id",
  as: "replies", // 别名，用于延迟加载
  comment: "一条评论可以有多个回复",
});

Comment.belongsTo(Comment, {
  foreignKey: "p_id",
  as: "parent", // 别名，用于延迟加载
  onDelete: "CASCADE", // 删除父评论时自动删除其所有回复
  comment: "回复评论属于一个父评论",
});

// 4. Category 自关联 (实现多级分类)
Category.hasMany(Category, {
  foreignKey: "p_id",
  as: "children", // 别名，用于延迟加载
  comment: "一个分类可以有多个子分类",
});

Category.belongsTo(Category, {
  foreignKey: "p_id",
  as: "parent", // 别名，用于延迟加载
  comment: "子分类属于一个父分类",
});

// 5. User 与 Article 的关系 (一对多)
User.hasMany(Article, {
  foreignKey: "user_id",
  as: "articles", // 别名，用于延迟加载
  comment: "一个用户可以有多篇文章",
});

Article.belongsTo(User, {
  foreignKey: "user_id",
  as: "author", // 别名，用于延迟加载
  comment: "每篇文章属于一个用户",
});

// 6. User 与 Comment 的关系 (一对多)
User.hasMany(Comment, {
  foreignKey: "user_id",
  as: "comments",
  comment: "一个用户可以有多个评论",
});

Comment.belongsTo(User, {
  foreignKey: "user_id",
  as: "commenter",
  comment: "每个评论属于一个用户",
});

// 相册和照片组：一对多
Album.hasMany(PhotoGroup, {
  foreignKey: "album_id",
  as: "groups",
  onDelete: "CASCADE",
});
PhotoGroup.belongsTo(Album, { foreignKey: "album_id", as: "album" });

// 照片组和照片：一对多
PhotoGroup.hasMany(Photo, {
  foreignKey: "group_id",
  as: "photos",
  onDelete: "CASCADE",
});
Photo.belongsTo(PhotoGroup, { foreignKey: "group_id", as: "group" });

// 相册和照片（保留兼容，直接查相册下所有照片）
Album.hasMany(Photo, {
  foreignKey: "album_id",
  as: "photos",
  onDelete: "CASCADE",
});
Photo.belongsTo(Album, { foreignKey: "album_id", as: "album" });

// 用户和相册、照片组
User.hasMany(Album, { foreignKey: "user_id", as: "albums" });
Album.belongsTo(User, { foreignKey: "user_id", as: "author" });
User.hasMany(PhotoGroup, { foreignKey: "user_id", as: "photoGroups" });
PhotoGroup.belongsTo(User, { foreignKey: "user_id", as: "author" });

/**=======================================================end====================================== */
