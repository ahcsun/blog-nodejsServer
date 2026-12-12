/**
 * @description 文章的路由 API 接口
 * @description Article's routing API interface
 * @author huangchang
 */
const router = require("express").Router();

const {
  ArticleValidator,
  ArticleUpdateValidator,
  PositiveIdParamsValidator,
  ArticleListValidator,
} = require("@validators/blog/article");
const { ArticleService } = require("@service/blog/article");
const validate = require("@middlewares/validate");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

/**
 * 创建文章（需 content:create）
 */
router.post(
  "/article/create",
  auth.hasPermission("content:create"),
  validate(ArticleValidator),
  async (req, res) => {
    res.success(await ArticleService.create(req));
  }
);

/**
 * 删除文章（需 content:delete）
 */
router.delete(
  "/article/del",
  auth.hasPermission("content:delete"),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await ArticleService.destroy(req));
  }
);

/**
 * 更新文章（需 content:update）
 */
router.put(
  "/article/update",
  // 编辑改内容需要 content:update；审核/发布只改状态时允许对应权限
  auth.hasAnyPermission(["content:update", "content:publish", "content:review"]),
  validate(ArticleUpdateValidator),
  async (req, res) => {
    res.success(await ArticleService.update(req));
  }
);

/**
 * 获取文章列表（公开）
 * 支持：page/limit/status/keyword/category_id/year/month
 */
router.get(
  "/article/getData",
  auth.optional(),
  validate(ArticleListValidator),
  async (req, res) => {
    const { list, meta } = await ArticleService.list(req);
    res.page(list, meta);
  }
);

/**
 * 后台文章列表（需 content:read）
 */
router.get(
  "/article/admin/list",
  auth.hasPermission("content:read"),
  validate(ArticleListValidator),
  async (req, res) => {
    const { list, meta } = await ArticleService.adminList(req);
    res.page(list, meta);
  }
);

/**
 * 后台文章详情（需 content:read，允许草稿）
 */
router.get(
  "/article/admin/detail",
  auth.hasPermission("content:read"),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await ArticleService.adminDetail(req));
  }
);

/**
 * 热门文章（公开）
 * GET /article/hot?limit=10
 */
router.get(
  "/article/hot",
  validate(ArticleListValidator),
  async (req, res) => {
    res.success(await ArticleService.hot(req));
  }
);

/**
 * 归档（公开）
 * 返回 [{ year, month, count }, ...]
 */
router.get("/article/archive", async (req, res) => {
  res.success(await ArticleService.archive(req));
});

/**
 * 归档页文章列表（公开）
 */
router.get("/article/archive/list", async (req, res) => {
  res.success(await ArticleService.archiveList(req));
});

/**
 * 点赞/取消点赞文章（登录）
 */
router.post(
  "/article/:id/favorite",
  auth.m(),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await ArticleService.favorite(req));
  }
);

/**
 * 当前用户是否点赞过该文章（登录）
 */
router.get(
  "/article/:id/favorite",
  auth.m(),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await ArticleService.favoriteStatus(req));
  }
);

/**
 * 查询文章详情（公开）
 */
router.get(
  "/article/detail",
  auth.optional(),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await ArticleService.detail(req));
  }
);

module.exports = router;